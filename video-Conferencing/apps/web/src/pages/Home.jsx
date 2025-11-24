// src/pages/Home.jsx
import { useNavigate } from "react-router-dom";
import { useState } from "react";

export default function Home() {
  const [roomId, setRoomId] = useState("");
  const navigate = useNavigate();

  return (
    <div>
      <h1>Join a room</h1>

      <input
        type="text"
        placeholder="Enter Room ID"
        value={roomId}
        onChange={(e) => setRoomId(e.target.value)}
      />

      <button onClick={() => navigate(`/room/${roomId}`)}>Join</button>
    </div>
  );
}
