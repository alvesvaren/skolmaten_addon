const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const popup = fs.readFileSync(require.resolve("../content/js/main.js"), "utf8");

for (const [today, offset, year, week, title] of [
    ["2025-06-11", -52, 2024, 24, "Vecka 24 (2024)"],
    ["2025-06-11", 0, 2025, 24, "Vecka 24 (denna veckan)"],
    ["2024-12-25", 1, 2025, 1, "Vecka 1 (2025)"],
    ["2024-12-30", 0, 2025, 1, "Vecka 1 (denna veckan)"],
    ["2025-01-01", 0, 2025, 1, "Vecka 1 (denna veckan)"],
    ["2021-01-01", 0, 2020, 53, "Vecka 53 (denna veckan)"],
]) {
    test(`${today} with offset ${offset} requests and displays ${title}`, async () => {
        const heading = {};
        let request;
        const context = {
            Date: class extends Date {
                constructor(value = today + "T00:15:00") {
                    super(value);
                }
            },
            document: {
                querySelector: (selector) => selector === "h2#displayed-week" ? heading : { addEventListener() {} },
                querySelectorAll: () => [],
            },
            browser: {
                storage: { sync: { get: async () => ({ stationId: 1 }) } },
                runtime: {
                    async sendMessage(message) {
                        request = message;
                        return [[], "Test"];
                    },
                },
            },
        };

        await vm.runInNewContext(popup, context);
        context.offset = offset;
        await context.refreshData();
        assert.deepEqual([request.year, request.week, heading.textContent], [year, week, title]);
    });
}
