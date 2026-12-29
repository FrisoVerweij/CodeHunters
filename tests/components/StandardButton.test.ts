import { describe, beforeEach, afterEach, it, expect, vi, type MockInstance } from "vitest";
import { mount } from "@vue/test-utils";
import StandardButton from "../../src/components/StandardButton.vue";

describe("StandardButton", () => {
  let playSpy: MockInstance;

  beforeEach(() => {
    vi.useFakeTimers();
    playSpy = vi.fn();
    vi.stubGlobal(
      "Audio",
      vi.fn(function (this: Record<string, unknown>) {
        this.play = playSpy;
        this.currentTime = 0;
        this.playbackRate = 1;
        this.preservesPitch = false;
        this.preload = "";
      }),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("renders the slot content", () => {
    const wrapper = mount(StandardButton, {
      props: { onClick: vi.fn() },
      slots: { default: "Join game" },
    });

    const button = wrapper.get("button");
    expect(button.text()).toBe("Join game");
    expect(button.attributes("disabled")).toBeUndefined();
  });

  it("sets is-down on pointerdown and clears it on pointerleave", async () => {
    const wrapper = mount(StandardButton, {
      props: { onClick: vi.fn() },
      slots: { default: "Play" },
    });
    const button = wrapper.get("button");

    await button.trigger("pointerdown");
    expect(button.classes()).toContain("is-down");
    expect(playSpy).toHaveBeenCalledTimes(1);

    // Calling pointerdown again while already down does nothing
    await button.trigger("pointerdown");
    expect(playSpy).toHaveBeenCalledTimes(1);

    await button.trigger("pointerleave");
    expect(button.classes()).not.toContain("is-down");
  });

  it("calls onClick after 250ms and plays release audio on click", async () => {
    const onClick = vi.fn();
    const wrapper = mount(StandardButton, {
      props: { onClick },
      slots: { default: "Play" },
    });

    await wrapper.get("button").trigger("click");

    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();

    vi.advanceTimersByTime(250);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("debounces rapid clicks and ignores pointerdown while debounce is active", async () => {
    const onClick = vi.fn();
    const wrapper = mount(StandardButton, {
      props: { onClick },
      slots: { default: "Play" },
    });
    const button = wrapper.get("button");

    await button.trigger("click");
    await button.trigger("pointerdown");
    await button.trigger("click");

    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(button.classes()).not.toContain("is-down");

    vi.advanceTimersByTime(250);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("ignores pointer and click events when disabled", async () => {
    const onClick = vi.fn();
    const wrapper = mount(StandardButton, {
      props: { onClick, isDisabled: true },
      slots: { default: "Play" },
    });
    const button = wrapper.get("button");

    expect(button.attributes("disabled")).toBeDefined();

    await button.trigger("pointerdown");
    await button.trigger("pointerleave");
    await button.trigger("click");
    vi.advanceTimersByTime(250);

    expect(button.classes()).not.toContain("is-down");
    expect(playSpy).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
  });
});
