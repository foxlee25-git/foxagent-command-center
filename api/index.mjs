import { handleWebRequest } from "../src/web-server.mjs";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  return handleWebRequest(req, res);
}
