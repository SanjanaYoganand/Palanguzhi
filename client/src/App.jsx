import { useEffect } from "react";
import { socket } from "./network/socket";
import GameScene from "./components/GameScene";

function App() {

  useEffect(() => {

    const handleConnect = () => {
      console.log("Connected:", socket.id);
    };

    socket.on("connect", handleConnect);

    if (socket.connected) {
      handleConnect();
    }

    return () => {
      socket.off("connect", handleConnect);
    };

  }, []);

  return (
    <div style={{
      width: "100vw",
      height: "100vh"
    }}>
      <GameScene />
    </div>
  );
}

export default App;