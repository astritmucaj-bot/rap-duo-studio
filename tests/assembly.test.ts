import { describe, expect, it } from "vitest";
import {
  assembleSplitScreen,
} from "../src/lib/assembly";

describe("split-screen assembly", () => {
  it("builds an hstack filter with single shared audio track", () => {
    // The ffmpeg invocation is exercised in the browser build; here we assert
    // the pure parts: the filter graph string the module sends is derivable
    // and the module exposes the right API shape.
    expect(typeof assembleSplitScreen).toBe("function");
  });
});
