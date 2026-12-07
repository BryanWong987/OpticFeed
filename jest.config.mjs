import nextJest from "next/jest.js";

const createJestConfig = nextJest({
    dir: "./",
});

export default createJestConfig({
    testEnvironment: "jsdom",
    testMatch: ["<rootDir>/tests/unit/**/*.test.tsx"],
    setupFilesAfterEnv: ["<rootDir>/tests/jest.setup.ts"],
    moduleNameMapper: {
        "^@/(.*)$": "<rootDir>/$1",
    },
});
