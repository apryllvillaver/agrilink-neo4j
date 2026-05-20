import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Edit3, Plus, Trash2 } from "lucide-react";
import api from "../utils/api";
import Modal from "./Modal";
import SearchBar from "./SearchBar";

const emptyFromFields = (fields) =>
  Object.fromEntries(fields.map((field) => [field.name, ""]));

export default function EntityManager({
  title,
  subtitle,
  endpoint,
  fields,
  columns,
  searchPlaceholder,
  mapSubmit
}) {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyFromFields(fields));

  async function load() {
    setLoading(true);

    try {
      const { data } = await api.get(endpoint, {
        params: { q: query }
      });

      setItems(data);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Failed to load records.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [query, endpoint]);

  const formTitle = useMemo(() => {
    return editing
      ? `Edit ${title.slice(0, -1)}`
      : `Add ${title.slice(0, -1)}`;
  }, [editing, title]);

  function openAdd() {
    setEditing(null);
    setForm(emptyFromFields(fields));
    setModalOpen(true);
  }

  function openEdit(item) {
    setEditing(item);

    const nextForm = Object.fromEntries(
      fields.map((field) => [field.name, item[field.name] || ""])
    );

    setForm(nextForm);
    setModalOpen(true);
  }

  async function save(event) {
    event.preventDefault();

    try {
      const payload = mapSubmit ? mapSubmit(form) : form;

      if (editing) {
        await api.put(`${endpoint}/${editing.id}`, payload);
        toast.success(`${title.slice(0, -1)} updated successfully.`);
      } else {
        await api.post(endpoint, payload);
        toast.success(`${title.slice(0, -1)} added successfully.`);
      }

      setModalOpen(false);
      setEditing(null);
      setForm(emptyFromFields(fields));
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Failed to save record.");
    }
  }

  async function remove(item) {
    if (!confirm(`Delete ${item.name || "this record"}?`)) return;

    try {
      await api.delete(`${endpoint}/${item.id}`);
      toast.success("Record deleted successfully.");
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Failed to delete record.");
    }
  }

  function renderCell(column, item) {
    const value = item[column.key];

    if (column.render) {
      return column.render(value, item);
    }

    if (Array.isArray(value)) {
      if (value.length === 0) return <span className="muted">—</span>;

      return (
        <ul className="farm-list-cell">
          {value.map((entry, index) => (
            <li key={index}>{entry}</li>
          ))}
        </ul>
      );
    }

    return value || <span className="muted">—</span>;
  }

  return (
    <section className="page-section">
      <div className="section-head">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>

        <button className="primary-btn" onClick={openAdd}>
          <Plus size={17} />
          Add Record
        </button>
      </div>

      <div className="toolbar">
        <SearchBar
          value={query}
          onChange={setQuery}
          placeholder={searchPlaceholder}
        />
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key}>{column.label}</th>
              ))}
              <th className="actions-col">Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length + 1}>Loading records...</td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1}>No records found.</td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id}>
                  {columns.map((column) => (
                    <td key={column.key}>{renderCell(column, item)}</td>
                  ))}

                  <td className="actions-cell">
                    <button
                      className="icon-action"
                      onClick={() => openEdit(item)}
                      title="Edit"
                    >
                      <Edit3 size={16} />
                    </button>

                    <button
                      className="icon-action danger"
                      onClick={() => remove(item)}
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        title={formTitle}
        onClose={() => setModalOpen(false)}
      >
        <form className="form-grid" onSubmit={save}>
          {fields.map((field) => (
            <label key={field.name}>
              <span>
                {field.label}
                {field.required ? " *" : ""}
              </span>

              {field.type === "textarea" ? (
                <textarea
                  value={form[field.name] || ""}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      [field.name]: event.target.value
                    })
                  }
                  required={field.required}
                />
              ) : field.type === "select" ? (
                <select
                  value={form[field.name] || ""}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      [field.name]: event.target.value
                    })
                  }
                  required={field.required}
                >
                  <option value="">Select {field.label}</option>

                  {(field.options || []).map((option) => (
                    <option
                      key={option.value || option}
                      value={option.value || option}
                    >
                      {option.label || option}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.type || "text"}
                  value={form[field.name] || ""}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      [field.name]: event.target.value
                    })
                  }
                  required={field.required}
                />
              )}
            </label>
          ))}

          <div className="form-actions">
            <button
              type="button"
              className="ghost-btn"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>

            <button className="primary-btn" type="submit">
              Save
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}