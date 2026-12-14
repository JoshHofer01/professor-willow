import { fireEvent, render, screen } from "@testing-library/react";
import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useLongPress } from "./use-long-press";

function Target({
  onLongPress,
  onClick = () => {},
  enabled,
}: {
  onLongPress: () => void;
  onClick?: () => void;
  enabled?: boolean;
}) {
  const handlers = useLongPress(onLongPress, { enabled });
  return (
    <div data-testid="target" {...handlers}>
      <a href="#card" onClick={onClick}>
        card link
      </a>
    </div>
  );
}

const touch = { pointerType: "touch", clientX: 100, clientY: 100 };

function press(target: HTMLElement, init = touch) {
  fireEvent.pointerDown(target, init);
}

describe("useLongPress", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("fires after the finger is held for the delay", () => {
    const onLongPress = vi.fn();
    render(<Target onLongPress={onLongPress} />);
    press(screen.getByTestId("target"));

    act(() => vi.advanceTimersByTime(499));
    expect(onLongPress).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onLongPress).toHaveBeenCalledTimes(1);
  });

  it("ignores the mouse", () => {
    const onLongPress = vi.fn();
    render(<Target onLongPress={onLongPress} />);
    press(screen.getByTestId("target"), { ...touch, pointerType: "mouse" });
    act(() => vi.advanceTimersByTime(1000));
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it("does nothing when disabled", () => {
    const onLongPress = vi.fn();
    render(<Target onLongPress={onLongPress} enabled={false} />);
    press(screen.getByTestId("target"));
    act(() => vi.advanceTimersByTime(1000));
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it("is cancelled by lifting the finger early", () => {
    const onLongPress = vi.fn();
    render(<Target onLongPress={onLongPress} />);
    const target = screen.getByTestId("target");
    press(target);
    act(() => vi.advanceTimersByTime(300));
    fireEvent.pointerUp(target, touch);
    act(() => vi.advanceTimersByTime(1000));
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it("is cancelled when the finger moves like a scroll", () => {
    const onLongPress = vi.fn();
    render(<Target onLongPress={onLongPress} />);
    const target = screen.getByTestId("target");
    press(target);
    fireEvent.pointerMove(target, { ...touch, clientY: 115 });
    act(() => vi.advanceTimersByTime(1000));
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it("tolerates a small wobble", () => {
    const onLongPress = vi.fn();
    render(<Target onLongPress={onLongPress} />);
    const target = screen.getByTestId("target");
    press(target);
    fireEvent.pointerMove(target, { ...touch, clientX: 104, clientY: 105 });
    act(() => vi.advanceTimersByTime(500));
    expect(onLongPress).toHaveBeenCalledTimes(1);
  });

  it("is cancelled when the browser takes over the touch", () => {
    const onLongPress = vi.fn();
    render(<Target onLongPress={onLongPress} />);
    const target = screen.getByTestId("target");
    press(target);
    fireEvent.pointerCancel(target, touch);
    act(() => vi.advanceTimersByTime(1000));
    expect(onLongPress).not.toHaveBeenCalled();
  });

  it("swallows the click that follows a long-press", () => {
    const onClick = vi.fn();
    render(<Target onLongPress={() => {}} onClick={onClick} />);
    const target = screen.getByTestId("target");
    press(target);
    act(() => vi.advanceTimersByTime(500));
    fireEvent.pointerUp(target, touch);
    const click = fireEvent.click(screen.getByText("card link"));

    expect(onClick).not.toHaveBeenCalled();
    expect(click).toBe(false); // default prevented: the link doesn't navigate
  });

  it("lets ordinary taps through", () => {
    const onClick = vi.fn();
    render(<Target onLongPress={() => {}} onClick={onClick} />);
    const target = screen.getByTestId("target");
    press(target);
    fireEvent.pointerUp(target, touch);
    fireEvent.click(screen.getByText("card link"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("stops swallowing shortly after release if no click came", () => {
    const onClick = vi.fn();
    render(<Target onLongPress={() => {}} onClick={onClick} />);
    const target = screen.getByTestId("target");
    press(target);
    act(() => vi.advanceTimersByTime(500));
    fireEvent.pointerUp(target, touch);
    act(() => vi.advanceTimersByTime(400));

    fireEvent.click(screen.getByText("card link"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("doesn't swallow the next real tap, even straight away", () => {
    const onClick = vi.fn();
    render(<Target onLongPress={() => {}} onClick={onClick} />);
    const target = screen.getByTestId("target");
    press(target);
    act(() => vi.advanceTimersByTime(500));
    fireEvent.pointerUp(target, touch);

    // A fresh tap before the swallow window ends.
    press(target);
    fireEvent.pointerUp(target, touch);
    fireEvent.click(screen.getByText("card link"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("treats an early Android context menu as the long-press and suppresses it", () => {
    const onLongPress = vi.fn();
    render(<Target onLongPress={onLongPress} />);
    const target = screen.getByTestId("target");
    press(target);
    act(() => vi.advanceTimersByTime(300));
    const menu = fireEvent.contextMenu(target);

    expect(onLongPress).toHaveBeenCalledTimes(1);
    expect(menu).toBe(false);
    act(() => vi.advanceTimersByTime(1000));
    expect(onLongPress).toHaveBeenCalledTimes(1);
  });

  it("leaves the context menu alone without a press", () => {
    render(<Target onLongPress={() => {}} />);
    expect(fireEvent.contextMenu(screen.getByTestId("target"))).toBe(true);
  });

  it("doesn't swallow a later keyboard click after being disabled mid-press", () => {
    const onClick = vi.fn();
    const { rerender } = render(<Target onLongPress={() => {}} onClick={onClick} />);
    press(screen.getByTestId("target"));
    act(() => vi.advanceTimersByTime(500));
    // Edit mode takes over the element; the release never reaches the hook.
    rerender(<Target onLongPress={() => {}} onClick={onClick} enabled={false} />);
    rerender(<Target onLongPress={() => {}} onClick={onClick} enabled />);

    // Enter on a focused link: a click with no pointerdown before it.
    fireEvent.click(screen.getByText("card link"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
