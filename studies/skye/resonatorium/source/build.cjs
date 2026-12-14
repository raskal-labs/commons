const fs = require("node:fs");
const path = require("node:path");
const rooms = require("./rooms.cjs");
const target = process.argv[2] ?? path.join(__dirname, "Commons-Skye-and-Resonatorium.html");
const template = fs.readFileSync(path.join(__dirname, "preview.html"), "utf8");
fs.writeFileSync(target, template.replace("__ROOMS__", JSON.stringify(rooms)));
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(rooms, null, 2));
