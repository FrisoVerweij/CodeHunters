import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import TextInputField from "../../src/components/TextInputField.vue";

describe("TextInputField", () => {
  it("renders a text input with the given placeholder", () => {
    const wrapper = mount(TextInputField, {
      props: { placeholder: "Type in your nickname" },
    });

    const input = wrapper.get("input");
    expect(input.attributes("type")).toBe("text");
    expect(input.attributes("placeholder")).toBe("Type in your nickname");
  });

  it("displays the initial model value", () => {
    const wrapper = mount(TextInputField, {
      props: { placeholder: "Nickname", modelValue: "Alice" },
    });

    expect(wrapper.get("input").element.value).toBe("Alice");
  });

  it("emits update:modelValue when the user types", async () => {
    const wrapper = mount(TextInputField, {
      props: { placeholder: "Nickname", modelValue: "" },
    });

    await wrapper.get("input").setValue("Bob");

    expect(wrapper.emitted("update:modelValue")).toEqual([["Bob"]]);
  });
});
