class ApiClient {
  constructor(baseURL) {
    this.baseURL = baseURL || "http://localhost:5000/api";
    this.token = null;
  }

  setToken(token) {
    this.token = token;
  }

  getToken() {
    return this.token;
  }

  async request(endpoint, options = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...options.headers,
    };

    if (this.token) headers["Authorization"] = `Bearer ${this.token}`;

    try {
      const res = await fetch(`${this.baseURL}${endpoint}`, {
        ...options,
        headers,
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          this.setToken(null);
          throw new Error("Session expired. Please login again.");
        }
        throw new Error(data.message || "Request failed");
      }

      return data;
    } catch (err) {
      console.log("API error", err);
      throw err;
    }
  }

  get(endpoint) {
    return this.request(endpoint);
  }
  post(endpoint, data) {
    return this.request(endpoint, { method: "POST", body: JSON.stringify(data) });
  }
  put(endpoint, data) {
    return this.request(endpoint, { method: "PUT", body: JSON.stringify(data) });
  }
  delete(endpoint) {
    return this.request(endpoint, { method: "DELETE" });
  }
}

const api = new ApiClient();
export default api;
