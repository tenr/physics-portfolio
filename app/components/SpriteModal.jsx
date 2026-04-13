"use client";

import { useEffect, useRef, useState } from "react";
import Matter from "matter-js";
import SpriteModal from "./SpriteModal";

export default function PhysicsWorld() {
  const sceneRef = useRef(null);
  const [activeContent, setActiveContent] = useState(null);

  useEffect(() => {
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
    } = Matter;

    // -----------------------------
    // ENGINE + WORLD SETUP
    // -----------------------------
    const engine = Engine.create();
    const world = engine.world;

    // -----------------------------
    // RENDER (CANVAS)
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
    // WALLS (BOUNDARIES)
    // prevents sprites from falling off screen
    // -----------------------------
    const walls = [
      // floor
      Bodies.rectangle(
        window.innerWidth / 2,
        window.innerHeight,
        window.innerWidth,
        50,
        { isStatic: true },
      ),

      // left wall
      Bodies.rectangle(0, window.innerHeight / 2, 50, window.innerHeight, {
        isStatic: true,
      }),

      // right wall
      Bodies.rectangle(
        window.innerWidth,
        window.innerHeight / 2,
        50,
        window.innerHeight,
        { isStatic: true },
      ),
    ];

    // -----------------------------
    // SAFE X POSITION
    // ensures sprites never spawn off screen
    // -----------------------------
    const getSafeX = (width) => {
      return width / 2 + Math.random() * (window.innerWidth - width);
    };

    // -----------------------------
    // CREATE SPRITE (MATTER BODY)
    // -----------------------------
    const createSprite = ({
      x,
      y,
      texture,
      width = 120,
      height = 120,
      scale = 0.3,
      restitution = 0.9,
      data,
    }) => {
      const body = Bodies.rectangle(x, y, width, height, {
        restitution,
        render: {
          sprite: {
            texture,
            xScale: scale,
            yScale: scale,
          },
        },
      });

      // attach custom data (modal, sound, etc.)
      body.customData = data;

      return body;
    };

    // -----------------------------
    // IMAGE PRELOADER
    // ensures images are ready BEFORE rendering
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
    // MOUSE (DRAG INTERACTION)
    // -----------------------------
    const mouse = Mouse.create(render.canvas);
    const mouseConstraint = MouseConstraint.create(engine, {
      mouse,
      constraint: {
        stiffness: 0.2,
      },
    });

    // -----------------------------
    // CLICK HANDLER
    // detects sprite interaction
    // -----------------------------
    const handleClick = (sprite) => {
      Events.on(mouseConstraint, "mousedown", (event) => {
        const mousePos = event.mouse.position;

        if (Matter.Bounds.contains(sprite.bounds, mousePos)) {
          const data = sprite.customData;

          // open modal
          if (data.type === "modal") {
            setActiveContent(data.content);
          }

          // play sound
          if (data.type === "sound") {
            const audio = new Audio(data.sound);
            audio.play();
          }
        }
      });
    };

    // -----------------------------
    // BUILD SPRITE CONFIGS
    // defines all sprite properties
    // -----------------------------
    const buildSpriteConfigs = (textures) => {
      return textures.map((texture, i) => {
        const width = 120 + Math.random() * 80; // random size

        return {
          texture,
          x: getSafeX(width), // safe X position
          y: -100 - i * 120, // stagger vertically above screen
          width,
          height: width,
          scale: width / 256, // normalize image scale
          restitution: 0.9,
          data: {
            type: i % 2 === 0 ? "modal" : "sound",
            content: "Example content",
            sound: "/sounds/test.mp3",
          },
          delay: i * 200, // stagger timing
        };
      });
    };

    // -----------------------------
    // INIT (MAIN FLOW)
    // -----------------------------
    const init = async () => {
      try {
        // preload images
        const [nintendo, gorillaz] = await Promise.all([
          loadImage("/sprites/nintendo.png"),
          loadImage("/sprites/gorillaz.png"),
        ]);

        const textures = [nintendo, gorillaz, nintendo];

        const configs = buildSpriteConfigs(textures);

        // add walls + mouse
        World.add(world, [...walls, mouseConstraint]);

        // spawn sprites with delay (stagger effect)
        configs.forEach((config) => {
          setTimeout(() => {
            const sprite = createSprite(config);

            // slight horizontal motion (feels natural)
            Body.setVelocity(sprite, {
              x: (Math.random() - 0.5) * 2,
              y: 0,
            });

            handleClick(sprite);

            World.add(world, sprite);
          }, config.delay);
        });
      } catch (err) {
        console.error("Image failed to load:", err);
      }
    };

    init();

    // -----------------------------
    // START ENGINE
    // -----------------------------
    Render.run(render);
    Runner.run(Runner.create(), engine);

    // -----------------------------
    // CLEANUP (IMPORTANT IN REACT)
    // -----------------------------
    return () => {
      Render.stop(render);
      World.clear(world);
      Engine.clear(engine);
      render.canvas.remove();
    };
  }, []);

  return (
    <>
      {/* canvas container */}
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

      {/* modal UI */}
      {activeContent && (
        <SpriteModal
          content={activeContent}
          onClose={() => setActiveContent(null)}
        />
      )}
    </>
  );
}
