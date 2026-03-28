import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const [mode, setMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [products, setProducts] = useState([]);
  const [productForm, setProductForm] = useState({ name: "", description: "", price: "" });
  const [editingProductId, setEditingProductId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const API_URL = "http://localhost:5000";

  const authHeaders = useMemo(
    () => ({
      headers: { Authorization: `Bearer ${token}` }
    }),
    [token]
  );

  const fetchProducts = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/api/products`, authHeaders);
      setProducts(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load products");
    }
  }, [authHeaders]);

  const resetMessages = () => {
    setError("");
    setSuccess("");
  };

  const handleAuth = async () => {
    resetMessages();
    try {
      const endpoint = mode === "login" ? "login" : "register";
      const body =
        mode === "login"
          ? { email: authForm.email, password: authForm.password }
          : { name: authForm.name, email: authForm.email, password: authForm.password };

      const res = await axios.post(`${API_URL}/api/auth/${endpoint}`, body);

      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      setAuthForm({ name: "", email: "", password: "" });
      setSuccess(`${mode === "login" ? "Login" : "Registration"} successful`);
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed");
    }
  };

  const handleLogout = () => {
    setToken("");
    setUser(null);
    setProducts([]);
    setEditingProductId(null);
    setProductForm({ name: "", description: "", price: "" });
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setSuccess("Logged out successfully");
  };

  const handleProductSubmit = async () => {
    resetMessages();
    if (!productForm.name || !productForm.price) {
      setError("Name and price are required");
      return;
    }

    try {
      if (editingProductId) {
        await axios.put(`${API_URL}/api/products/${editingProductId}`, productForm, authHeaders);
        setSuccess("Product updated");
      } else {
        await axios.post(`${API_URL}/api/products`, productForm, authHeaders);
        setSuccess("Product added");
      }

      setProductForm({ name: "", description: "", price: "" });
      setEditingProductId(null);
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save product");
    }
  };

  const handleEdit = (product) => {
    resetMessages();
    setEditingProductId(product.id);
    setProductForm({
      name: product.name,
      description: product.description || "",
      price: String(product.price)
    });
  };

  const handleDelete = async (id) => {
    resetMessages();
    try {
      await axios.delete(`${API_URL}/api/products/${id}`, authHeaders);
      setSuccess("Product deleted");
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete product");
    }
  };

  const cancelEdit = () => {
    setEditingProductId(null);
    setProductForm({ name: "", description: "", price: "" });
  };

  useEffect(() => {
    if (token) {
      fetchProducts();
    }
  }, [token, fetchProducts]);

  if (!token) {
    return (
      <div className="page">
        <div className="card">
          <h2>Product Management System</h2>
          <p className="subtext">{mode === "login" ? "Login to continue" : "Create an account"}</p>

          {mode === "register" && (
            <input
              type="text"
              placeholder="Name"
              value={authForm.name}
              onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
            />
          )}

          <input
            type="email"
            placeholder="Email"
            value={authForm.email}
            onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
          />

          <input
            type="password"
            placeholder="Password"
            value={authForm.password}
            onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
          />

          {error && <p className="message error">{error}</p>}
          {success && <p className="message success">{success}</p>}

          <button onClick={handleAuth}>{mode === "login" ? "Login" : "Register"}</button>

          <p className="switch-text">
            {mode === "login" ? "New user?" : "Already have an account?"}{" "}
            <span onClick={() => setMode(mode === "login" ? "register" : "login")}>
              {mode === "login" ? "Register here" : "Login here"}
            </span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="card product-card">
        <div className="top-bar">
          <div>
            <h2>Welcome, {user?.name}</h2>
            <p className="subtext">Manage your products below</p>
          </div>
          <button className="danger" onClick={handleLogout}>
            Logout
          </button>
        </div>

        <div className="product-form">
          <input
            type="text"
            placeholder="Product name"
            value={productForm.name}
            onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
          />
          <input
            type="text"
            placeholder="Description"
            value={productForm.description}
            onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
          />
          <input
            type="number"
            placeholder="Price"
            value={productForm.price}
            onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
          />
        </div>

        {error && <p className="message error">{error}</p>}
        {success && <p className="message success">{success}</p>}

        <div className="button-row">
          <button onClick={handleProductSubmit}>
            {editingProductId ? "Update Product" : "Add Product"}
          </button>
          {editingProductId && (
            <button className="secondary" onClick={cancelEdit}>
              Cancel Edit
            </button>
          )}
        </div>

        <h3>Your Products</h3>
        {products.length === 0 && <p className="subtext">No products yet.</p>}
        <ul className="product-list">
          {products.map((product) => (
            <li key={product.id}>
              <div>
                <strong>{product.name}</strong>
                <p>{product.description || "No description"}</p>
                <small>Price: Rs. {product.price}</small>
              </div>
              <div className="actions">
                <button className="secondary" onClick={() => handleEdit(product)}>
                  Edit
                </button>
                <button className="danger" onClick={() => handleDelete(product.id)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default App;
