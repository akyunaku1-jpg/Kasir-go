import { useRef, useState, useEffect, useCallback } from "react";

interface DragScrollState {
  canScrollLeft: boolean;
  canScrollRight: boolean;
}

export function useDragScroll<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollStart = useRef(0);
  const velocity = useRef(0);
  const lastX = useRef(0);
  const lastTime = useRef(0);
  const animationFrame = useRef(0);
  const dragDistance = useRef(0);

  const [edges, setEdges] = useState<DragScrollState>({
    canScrollLeft: false,
    canScrollRight: false,
  });

  const updateEdges = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({
      canScrollLeft: el.scrollLeft > 1,
      canScrollRight: el.scrollLeft < el.scrollWidth - el.clientWidth - 1,
    });
  }, []);

  const applyMomentum = useCallback(() => {
    const el = ref.current;
    if (!el) return;

    const friction = 0.94;
    const minVelocity = 0.5;

    const step = () => {
      velocity.current *= friction;
      if (Math.abs(velocity.current) < minVelocity) {
        velocity.current = 0;
        updateEdges();
        return;
      }
      el.scrollLeft -= velocity.current;
      updateEdges();
      animationFrame.current = requestAnimationFrame(step);
    };

    cancelAnimationFrame(animationFrame.current);
    animationFrame.current = requestAnimationFrame(step);
  }, [updateEdges]);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;

    cancelAnimationFrame(animationFrame.current);
    isDragging.current = true;
    dragDistance.current = 0;
    startX.current = e.clientX;
    scrollStart.current = el.scrollLeft;
    lastX.current = e.clientX;
    lastTime.current = Date.now();
    velocity.current = 0;

    el.style.cursor = "grabbing";
    el.style.userSelect = "none";
  }, []);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging.current) return;
    const el = ref.current;
    if (!el) return;

    const dx = e.clientX - startX.current;
    dragDistance.current = Math.abs(dx);
    el.scrollLeft = scrollStart.current - dx;

    const now = Date.now();
    const dt = now - lastTime.current;
    if (dt > 0) {
      velocity.current = (e.clientX - lastX.current) / dt * 16;
    }
    lastX.current = e.clientX;
    lastTime.current = now;

    updateEdges();
  }, [updateEdges]);

  const onMouseUp = useCallback(() => {
    if (!isDragging.current) return;
    isDragging.current = false;

    const el = ref.current;
    if (el) {
      el.style.cursor = "grab";
      el.style.removeProperty("user-select");
    }

    if (Math.abs(velocity.current) > 1) {
      applyMomentum();
    }
  }, [applyMomentum]);

  const onMouseLeave = useCallback(() => {
    if (!isDragging.current) return;
    onMouseUp();
  }, [onMouseUp]);

  /** Suppress click when the user dragged more than 5px */
  const onClickCapture = useCallback((e: React.MouseEvent) => {
    if (dragDistance.current > 5) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    updateEdges();
    el.style.cursor = "grab";

    const handleScroll = () => updateEdges();
    const handleResize = () => updateEdges();

    el.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleResize);

    return () => {
      el.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrame.current);
    };
  }, [updateEdges]);

  return {
    ref,
    edges,
    handlers: {
      onMouseDown,
      onMouseMove,
      onMouseUp,
      onMouseLeave,
      onClickCapture,
    },
  };
}
