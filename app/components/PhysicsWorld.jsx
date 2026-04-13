"use client";

import { useEffect, useRef, useState } from "react";
import Matter from "matter-js";
import SpriteModal from "./SpriteModal";

export default function PhysicsWorld() {
  const sceneRef = useRef(null);
  const [activeContent, setActiveContent] = useState(null);
  const hasInitialized = useRef(false);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const {
      Engine,
      Render,
      Runner,
      World,
      Bodies,
      Mouse,
      MouseConstraint,
      Events,
      Body,
      Composite,
    } = Matter;

    // -----------------------------
    // ENGINE
    // -----------------------------
    const engine = Engine.create();
    const world = engine.world;
    engine.gravity.y = 1;

    // -----------------------------
    // RENDER
    // -----------------------------
    const render = Render.create({
      element: sceneRef.current,
      engine,
      options: {
        width: window.innerWidth,
        height: window.innerHeight,
        wireframes: false,
        background: "#0c0c0c",
      },
    });

    // -----------------------------
    // WALLS
    // -----------------------------
    const walls = [
      Bodies.rectangle(
        window.innerWidth / 2,
        window.innerHeight,
        window.innerWidth,
        50,
        { isStatic: true },
      ),
      Bodies.rectangle(0, window.innerHeight / 2, 50, window.innerHeight, {
        isStatic: true,
      }),
      Bodies.rectangle(
        window.innerWidth,
        window.innerHeight / 2,
        50,
        window.innerHeight,
        { isStatic: true },
      ),
    ];

    // -----------------------------
    // SIZE SYSTEM (🔥 key upgrade)
    // -----------------------------
    const sizeMap = {
      small: 30,
      medium: 40,
      large: 60,
      hero: 70,
    };

    // -----------------------------
    // SAFE X POSITION
    // -----------------------------
    const getSafeX = (width) => {
      return width / 2 + Math.random() * (window.innerWidth - width);
    };

    // -----------------------------
    // CREATE SPRITE
    // -----------------------------
    const createSprite = ({
      x,
      y,
      texture,
      size = "medium",
      restitution = 0.8,
      frictionAir = 0.02,
      density = 0.002,
      data,
    }) => {
      const width = sizeMap[size];
      const scale = width / 256; // assumes ~256px images

      const body = Bodies.rectangle(x, y, width, width, {
        restitution,
        frictionAir,
        density,
        render: {
          sprite: {
            texture,
            xScale: scale,
            yScale: scale,
          },
        },
      });

      body.customData = data;
      return body;
    };

    // -----------------------------
    // IMAGE LOADER
    // -----------------------------
    const loadImage = (src) => {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.src = src;
        img.onload = () => resolve(src);
        img.onerror = reject;
      });
    };

    // -----------------------------
    // INTERACTION (tap vs drag)
    // -----------------------------
    let startPos = null;
    let lastPos = null;
    let velocity = { x: 0, y: 0 };
    let isDragging = false;

    const TAP_THRESHOLD = 10;

    const mouse = Mouse.create(render.canvas);

    const mouseConstraint = MouseConstraint.create(engine, {
      mouse,
      constraint: {
        stiffness: 0.08,
        damping: 0.2,
        render: { visible: false },
      },
    });

    Events.on(mouseConstraint, "mousedown", (event) => {
      startPos = { ...event.mouse.position };
      lastPos = { ...event.mouse.position };
      velocity = { x: 0, y: 0 };
      isDragging = false;
    });

    Events.on(mouseConstraint, "mousemove", (event) => {
      if (!startPos) return;

      const current = event.mouse.position;

      const dx = current.x - startPos.x;
      const dy = current.y - startPos.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance > TAP_THRESHOLD) isDragging = true;

      velocity = {
        x: current.x - lastPos.x,
        y: current.y - lastPos.y,
      };

      lastPos = current;

      // rotation while dragging
      if (event.source.body) {
        Body.setAngularVelocity(event.source.body, velocity.x * 0.01);
      }
    });

    Events.on(mouseConstraint, "mouseup", (event) => {
      const mousePos = event.mouse.position;

      // TAP
      if (!isDragging) {
        const bodies = Composite.allBodies(world);

        bodies.forEach((body) => {
          if (
            body.customData &&
            Matter.Bounds.contains(body.bounds, mousePos)
          ) {
            const data = body.customData;

            if (data.type === "modal") {
              setActiveContent(data.content);
            }

            if (data.type === "sound") {
              new Audio(data.sound).play();
            }
          }
        });
      }

      // THROW
      if (isDragging && event.source.body) {
        Body.setVelocity(event.source.body, {
          x: velocity.x * 1.5,
          y: velocity.y * 1.5,
        });
      }

      startPos = null;
    });

    // -----------------------------
    // SPRITE CONFIG (🔥 CLEAN SYSTEM)
    // -----------------------------
    const buildSpriteConfigs = (textures) => {
      return [
        {
          texture: textures.nintendo,
          size: "medium",
          x: getSafeX(sizeMap.hero),
          y: -100,
          restitution: 0.7,
          frictionAir: 0.01, // heavier feel
          density: 0.004,
          data: {
            type: "modal",
            content: "Nintendo World",
          },
          delay: 0,
        },

        {
          texture: textures.gorillaz,
          size: "small",
          x: getSafeX(sizeMap.small),
          y: -220,
          restitution: 1.0,
          frictionAir: 0.03, // floaty
          density: 0.001,
          data: {
            type: "sound",
            sound: "/sounds/test.mp3",
          },
          delay: 200,
        },
      ];
    };

    // -----------------------------
    // INIT
    // -----------------------------
    const init = async () => {
      try {
        const [nintendo, gorillaz] = await Promise.all([
          loadImage("/sprites/nintendo.png"),
          loadImage("/sprites/gorillaz.png"),
        ]);

        const textures = { nintendo, gorillaz };

        const configs = buildSpriteConfigs(textures);

        World.add(world, [...walls, mouseConstraint]);

        configs.forEach((config) => {
          setTimeout(() => {
            const sprite = createSprite(config);

            // slight natural motion
            Body.setVelocity(sprite, {
              x: (Math.random() - 0.5) * 2,
              y: 0,
            });

            World.add(world, sprite);
          }, config.delay);
        });
      } catch (err) {
        console.error("Image load error:", err);
      }
    };

    init();

    Render.run(render);
    Runner.run(Runner.create(), engine);

    return () => {
      Render.stop(render);
      World.clear(world);
      Engine.clear(engine);
      render.canvas.remove();
    };
  }, []);

  return (
    <>
      <div
        ref={sceneRef}
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
        }}
      />

      {activeContent && (
        <SpriteModal
          content={activeContent}
          onClose={() => setActiveContent(null)}
        />
      )}
    </>
  );
}
