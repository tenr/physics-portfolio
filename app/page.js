"use client";

import { useEffect, useState } from "react";
import PhysicsWorld from "./components/PhysicsWorld";

export default function Home() {
  const [isMobile, setIsMobile] = useState(true);

  useEffect(() => {
    const check = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  if (!isMobile) {
    return (
      <div style={styles.block}>
        <h1>Use your phone</h1>
        <p>This experience is mobile only.</p>
      </div>
    );
  }

  return <PhysicsWorld />;
}

const styles = {
  block: {
    height: "100vh",
    background: "#0c0c0c",
    color: "white",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
  },
};
