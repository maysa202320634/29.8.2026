from fastapi import FastAPI, WebSocket, HTTPException
import psutil
import asyncio
from sqlalchemy import select, update
from app.database import engine
from app.models import readings

app = FastAPI()

def get_reading():
   return psutil.cpu_percent(interval=1)

def get_memory_reading():
   return psutil.virtual_memory().percent

@app.websocket("/ws/metrics")
async def metrics_websocket(websocket: WebSocket):
   await websocket.accept()
   try:
       while True:
           cpu_usage = get_reading()
           memory_usage = get_memory_reading()
           if cpu_usage > 80:
               cpu_status = "warning"
           else:
               cpu_status = "ok"
           if memory_usage > 80:
               memory_status = "warning"
           else:
               memory_status = "ok"
           with engine.connect() as connection:
               result = connection.execute(
                   readings.insert().values(
                       value=cpu_usage,
                       status=cpu_status,
                       memory_value=memory_usage,
                       memory_status=memory_status,
                       resolved=0
                   )
               )
               connection.commit()
               reading_id = result.inserted_primary_key[0]
           await websocket.send_json({
               "id": reading_id,
               "value": cpu_usage,
               "status": cpu_status,
               "memory_value": memory_usage,
               "memory_status": memory_status,
               "resolved": 0
           })
           await asyncio.sleep(2)
   except Exception as e:
       print("WebSocket disconnected:", e)

@app.get("/api/readings/recent")
def get_recent_readings():
   query = (
       select(readings)
       .order_by(readings.c.id.desc())
       .limit(10)
   )
   with engine.connect() as connection:
       result = connection.execute(query)
       rows = result.mappings().all()
   return [dict(row) for row in rows]

@app.put("/api/readings/{reading_id}/resolve")
def resolve_reading(reading_id: int):
   with engine.connect() as connection:
       result = connection.execute(
           update(readings)
           .where(readings.c.id == reading_id)
           .values(resolved=1)
       )
       connection.commit()
       if result.rowcount == 0:
           raise HTTPException(
               status_code=404,
               detail="Reading not found"
           )
   return {
       "message": "Reading resolved successfully",
       "id": reading_id
   }