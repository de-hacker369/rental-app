/** Runs in the browser. Sends one photo. Only this older way of sending tells how much has gone. */
export function sendPhoto(address: string, file: Blob, onPercent: (percent: number) => void) {
  return new Promise<{ path: string } | { problem: string }>((done) => {
    const request = new XMLHttpRequest();
    request.open("POST", address);
    request.responseType = "json";
    request.timeout = 120_000;
    request.setRequestHeader("content-type", "image/jpeg");
    request.upload.onprogress = ({ loaded, total }) => onPercent(Math.round((loaded / total) * 100));
    request.onload = () => done(request.response?.path || request.response?.problem ? request.response : { problem: request.status ? "server" : "internet" });
    request.onerror = request.ontimeout = () => done({ problem: "internet" });
    request.send(file);
  });
}
