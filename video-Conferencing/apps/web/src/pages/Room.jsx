// src/pages/Room.jsx
import { useParams } from "react-router-dom";
import Call from "../components/Call";

export default function Room() {
  const { roomId } = useParams();
  const token = "dummy-token"; // replace with real auth

  return (
    <div>
      <h2>Room: {roomId}</h2>
      <Call roomId={roomId} token={token} />
    </div>
  );
}
