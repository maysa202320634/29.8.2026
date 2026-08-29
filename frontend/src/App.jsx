import { useEffect, useState } from "react";

function App() {

  const [cpu, setCpu] = useState(null);

  const [status, setStatus] = useState("ok");

  const [memory, setMemory] = useState(null);

  const [memoryStatus, setMemoryStatus] = useState("ok");

  const [readings, setReadings] = useState([]);

  const [warnings, setWarnings] = useState([]);

  useEffect(() => {

    loadReadings();

  }, []);

  const loadReadings = async () => {

    try {

      const response = await fetch(

        "http://127.0.0.1:8000/api/readings/recent"

      );

      const data = await response.json();

      setReadings(data);

      const recentWarnings = data.filter(

        (reading) =>

          reading.resolved !== 1 &&

          (reading.status === "warning" ||

            reading.memory_status === "warning")

      );

      setWarnings(recentWarnings);

    } catch (error) {

      console.error("Error fetching readings:", error);

    }

  };

  useEffect(() => {

    const websocket = new WebSocket(

      "ws://127.0.0.1:8000/ws/metrics"

    );

    websocket.onopen = () => {

      console.log("Connected to WebSocket");

    };

    websocket.onmessage = (event) => {

      const data = JSON.parse(event.data);

      setCpu(data.value);

      setStatus(data.status);

      setMemory(data.memory_value);

      setMemoryStatus(data.memory_status);

      const newReading = {

        id: data.id,

        value: data.value,

        status: data.status,

        memory_value: data.memory_value,

        memory_status: data.memory_status,

        resolved: 0,

        created_at: new Date().toISOString(),

      };

      setReadings((previousReadings) => {

        return [newReading, ...previousReadings].slice(0, 10);

      });

      if (

        data.status === "warning" ||

        data.memory_status === "warning"

      ) {

        setWarnings((previousWarnings) => {

          return [newReading, ...previousWarnings].slice(0, 10);

        });

      }

    };

    websocket.onerror = (error) => {

      console.error("WebSocket error:", error);

    };

    websocket.onclose = () => {

      console.log("WebSocket disconnected");

    };

    return () => {

      websocket.close();

    };

  }, []);

  const resolveWarning = async (id) => {

    console.log("Resolving warning ID:", id);

    try {

      const response = await fetch(

        `http://127.0.0.1:8000/api/readings/${id}/resolve`,

        {

          method: "PUT",

        }

      );

      const result = await response.json();

      console.log("Resolve response:", result);

      if (!response.ok) {

        throw new Error(result.detail || "Failed to resolve warning");

      }

      setWarnings((previousWarnings) =>

        previousWarnings.filter(

          (warning) => warning.id !== id

        )

      );

      setReadings((previousReadings) =>

        previousReadings.map((reading) =>
reading.id === id

            ? {

                ...reading,

                resolved: 1,

              }

            : reading

        )

      );

    } catch (error) {

      console.error("Error resolving warning:", error);

    }

  };

  return (
<div className="app">
<h1>Live Server Health Monitor</h1>
<div className="metrics">
<div className="card">
<h2>CPU Usage</h2>
<div className="cpu-value">

            {cpu !== null

              ? `${cpu}%`

              : "Connecting..."}
</div>
<div className={`status ${status}`}>

            {status.toUpperCase()}
</div>
</div>
<div className="card">
<h2>Memory Usage</h2>
<div className="cpu-value">

            {memory !== null

              ? `${memory}%`

              : "Connecting..."}
</div>
<div className={`status ${memoryStatus}`}>

            {memoryStatus.toUpperCase()}
</div>
</div>
</div>
<div className="history">
<h2>Recent Readings</h2>

        {readings.length === 0 ? (
<p>No readings yet.</p>

        ) : (

          readings.map((reading) => (
<div

              className="reading"

              key={reading.id}
>
<div>
<strong>CPU:</strong>{" "}

                {reading.value}%
<br />
<strong>Memory:</strong>{" "}

                {reading.memory_value}%
</div>
<div>
<span

                  className={`status ${reading.status}`}
>

                  CPU{" "}

                  {reading.status.toUpperCase()}
</span>
<span

                  className={`status ${reading.memory_status}`}
>

                  Memory{" "}

                  {reading.memory_status.toUpperCase()}
</span>
</div>
</div>

          ))

        )}
</div>
<div className="history">
<h2>Recent Warnings</h2>

        {warnings.length === 0 ? (
<p>No warnings yet.</p>

        ) : (

          warnings.map((warning) => (
<div

              className="reading"

              key={warning.id}
>
<div>
<strong>CPU:</strong>{" "}

                {warning.value}%
<br />
<strong>Memory:</strong>{" "}

                {warning.memory_value}%
</div>
<div>
<span className="status warning">

                  WARNING
</span>
<button

                  onClick={() =>

                    resolveWarning(warning.id)

                  }
>

                  Resolve
</button>
</div>
</div>

          ))

        )}
</div>
</div>

  );

}

export default App;
 
