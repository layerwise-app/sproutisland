self.onmessage = ({ data }) => setInterval(() => self.postMessage(0), data);
