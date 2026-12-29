import { useContext, useEffect, useRef, useState } from "react";
import classNames from "classnames";
import { DarkModeContext } from "../../../context/DarkModeContext";
import cursorIcon from "../../../assets/icons/cursor.png";
import styles from "./StarCursor.module.scss";

// fraction of the remaining distance left after each 60fps frame;
// higher = the star lags further behind the mouse
const SMOOTHING = 0.65;
const FRAME_MS = 1000 / 60;
const CLICKABLE_ELEMENTS = "a, button, summary";

// the star drops a speck of dust each time it travels this many pixels
const DUST_SPACING = 10;
const DUST_LIFETIME_MS = 800;

const randomNumberBetween = (min, max) => min + Math.random() * (max - min);

const dropDust = (container, { x, y }) => {
  const speck = document.createElement("span");
  const size = randomNumberBetween(4, 6);
  const startX = x + randomNumberBetween(-5, 5);
  const startY = y + randomNumberBetween(-5, 5);
  const endX = startX + randomNumberBetween(-12, 12);
  const endY = startY + randomNumberBetween(8, 26);

  speck.style.width = speck.style.height = `${size}px`;
  container.appendChild(speck);
  speck.animate(
    [
      { transform: `translate(${startX}px, ${startY}px) scale(1)`, opacity: 1 },
      { transform: `translate(${endX}px, ${endY}px) scale(0)`, opacity: 0 },
    ],
    { duration: DUST_LIFETIME_MS, easing: "ease-out", fill: "forwards" },
  ).onfinish = () => speck.remove();
};

const StarCursor = () => {
  const darkMode = useContext(DarkModeContext);
  const ref = useRef(null);
  const dustRef = useRef(null);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    const position = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const target = { ...position };
    const lastDust = { ...position };
    let frame = null;
    let lastTime = 0;

    const draw = () => {
      ref.current.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`;
    };

    const follow = (time) => {
      const step = 1 - SMOOTHING ** ((time - lastTime) / FRAME_MS);
      lastTime = time;
      position.x += (target.x - position.x) * step;
      position.y += (target.y - position.y) * step;

      const settled =
        Math.hypot(target.x - position.x, target.y - position.y) < 0.1;
      if (settled) Object.assign(position, target);
      draw();

      const travelled = Math.hypot(
        position.x - lastDust.x,
        position.y - lastDust.y,
      );
      if (travelled >= DUST_SPACING) {
        dropDust(dustRef.current, position);
        Object.assign(lastDust, position);
      }

      frame = settled ? null : requestAnimationFrame(follow);
    };

    const handleMove = (e) => {
      target.x = e.clientX;
      target.y = e.clientY;
      if (frame === null) {
        lastTime = performance.now() - FRAME_MS;
        frame = requestAnimationFrame(follow);
      }
    };

    const handleOver = (e) =>
      setHovering(Boolean(e.target.closest(CLICKABLE_ELEMENTS)));

    draw();
    window.addEventListener("mousemove", handleMove);
    document.addEventListener("mouseover", handleOver);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseover", handleOver);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className={styles.wrapper} aria-hidden="true">
      <div ref={dustRef} className={styles.dust} />
      <div ref={ref} className={styles.follower}>
        <img
          className={classNames(styles.star, {
            [styles.dark]: darkMode,
            [styles.hovering]: hovering,
          })}
          src={cursorIcon}
          alt=""
        />
      </div>
    </div>
  );
};

export default StarCursor;
