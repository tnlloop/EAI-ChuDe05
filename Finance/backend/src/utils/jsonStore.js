const fs = require('fs');
const path = require('path');


class JsonStore {
  constructor(filePath, initialValue = []) {
    this.filePath = filePath;
    this.initialValue = initialValue;
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    if (!fs.existsSync(filePath)) this.write(this._initial());
  }

  _initial() {
    return JSON.parse(JSON.stringify(this.initialValue));
  }

  read() {
    try {
      const raw = fs.readFileSync(this.filePath, 'utf8');
      return raw.trim() ? JSON.parse(raw) : this._initial();
    } catch (err) {
      if (err instanceof SyntaxError) {
        fs.renameSync(this.filePath, `${this.filePath}.corrupt-${Date.now()}`);
        const fresh = this._initial();
        this.write(fresh);
        return fresh;
      }
      if (err.code === 'ENOENT') {
        const fresh = this._initial();
        this.write(fresh);
        return fresh;
      }
      throw err;
    }
  }

  write(data) {
    const tmp = `${this.filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, this.filePath);
  }
}

module.exports = JsonStore;
