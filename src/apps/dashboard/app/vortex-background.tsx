"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, ViewTransition, type CSSProperties } from "react";
import type {} from "react/canary";
import styles from "./landing-page.module.css";

const artwork = ["/auth-slide-metal-face.jpeg", "/auth-slide-dragon.jpeg", "/auth-slide-ribbon.jpeg", "/auth-slide-mesh.jpeg", "/auth-coffee.jpg"];
const cards = Array.from({ length: 36 }, (_, index) => {
  const angle = (index * 137.508 * Math.PI) / 180;
  const x = Math.cos(angle) * 67;
  const y = Math.sin(angle) * 77;
  return {
    src: artwork[index % artwork.length],
    style: {
      "--from-x": `${x.toFixed(3)}vw`, "--from-y": `${y.toFixed(3)}vh`,
      "--mid-x": `${(x * .56 - y * .14).toFixed(3)}vw`, "--mid-y": `${(y * .56 + x * .14).toFixed(3)}vh`,
      "--near-x": `${(x * .12 - y * .06).toFixed(3)}vw`, "--near-y": `${(y * .12 + x * .06).toFixed(3)}vh`,
      "--tilt": `${((index * 29) % 76) - 38}deg`, "--turn": `${((index * 29) % 76) - 15}deg`,
      "--duration": `${22 + (index % 5) * 1.3}s`, "--delay": `${-index * 1.13 - 3}s`,
      "--card-width": `${128 + (index % 4) * 21}px`,
    } as CSSProperties,
  };
});

export default function VortexBackground() {
  const scene = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // One tab-wide clock preserves the image positions across client-side
    // navigation instead of restarting the homepage animation on auth pages.
    scene.current?.style.setProperty("--scene-time", `${performance.now() / 1000}s`);
  }, []);
  return <ViewTransition name="oxyyra-public-background" default="none"
    share={{ "public-auth": "oxyyra-background-anchor", default: "none" }}>
    <div className={styles.background} ref={scene} data-vortex-background aria-hidden="true">
      <div className={styles.grain} />
      <div className={styles.gallery}>
        {cards.map((card, index) => <div className={styles.card} style={card.style} key={index}>
          <Image src={card.src} alt="" fill sizes="200px" loading="eager" />
        </div>)}
      </div>
    </div>
  </ViewTransition>;
}
