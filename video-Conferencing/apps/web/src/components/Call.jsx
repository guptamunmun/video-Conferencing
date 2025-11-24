// src/components/Call.jsx
import { useEffect, useRef } from "react";
import io from "socket.io-client";

export default function Call({ roomId, token }) {
  const pc = useRef(new RTCPeerConnection());
  const socket = useRef(null);

  const localRef = useRef();
  const remoteRef = useRef();

  useEffect(() => {
    socket.current = io("http://localhost:4000", {
      auth: { token },
    });

    socket.current.emit("join-room", { roomId });

    navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((stream) => {
        localRef.current.srcObject = stream;
        stream.getTracks().forEach((t) => pc.current.addTrack(t, stream));
      });

    pc.current.ontrack = (event) => {
      remoteRef.current.srcObject = event.streams[0];
    };

    socket.current.on("signal", async ({ from, data }) => {
      if (data.type === "offer") {
        await pc.current.setRemoteDescription(data);
        const answer = await pc.current.createAnswer();
        await pc.current.setLocalDescription(answer);

        socket.current.emit("signal", {
          to: from,
          data: pc.current.localDescription,
        });
      } else if (data.type === "answer") {
        await pc.current.setRemoteDescription(data);
      } else if (data.candidate) {
        await pc.current.addIceCandidate(data.candidate);
      }
    });

    pc.current.onicecandidate = (event) => {
      if (event.candidate) {
        socket.current.emit("signal", {
          to: roomId,
          data: { candidate: event.candidate },
        });
      }
    };
  }, []);

  return (
    <div>
      <video ref={localRef} autoPlay muted playsInline style={{ width: "40%" }} />
      <video ref={remoteRef} autoPlay playsInline style={{ width: "40%" }} />
    </div>
  );
}
