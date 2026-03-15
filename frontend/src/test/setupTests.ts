// Use the Vitest integration, which imports expect from 'vitest' and extends it.
import "@testing-library/jest-dom/vitest";

import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// Clean up the DOM after each test
afterEach(() => {
  cleanup();
});
