const fs = require("fs/promises");
const util = require("node:util");

const agenTools = {
  async readFile({ path }) {
    try {
      const content = await fs.readFile(path, "utf-8");
      return {
        success: true,
        content,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  },

  async writeFile({ path: filePath, content }) {
    try {
      const dir = path.dirname(filePath);
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(filePath, content, "utf8");
      return { success: true, content: `File written: ${filePath}` };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  async exec({ command }) {
    const exec = util.promisify(require("node:child_process").exec);
    try {
      const { stdout, stderr } = await exec(command);
      if (stderr) {
        console.warn("Cảnh báo (stderr):", stderr);
      }
      return {
        success: true,
        stdout,
        stderr,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  },
};

module.exports = agenTools;
