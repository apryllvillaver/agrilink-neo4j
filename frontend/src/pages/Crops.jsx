import React from "react";
import EntityManager from "../components/EntityManager";

export default function Crops() {
  return (
    <EntityManager
      title="Crops"
      subtitle="Manage agricultural products available in the local supply network."
      endpoint="/entities/Crop"
      searchPlaceholder="Search crops by name, category, or season..."
      fields={[
        { name: "name", label: "Crop Name", required: true },
        { name: "category", label: "Category", required: true },
        { name: "season", label: "Season" },
        { name: "unit", label: "Unit" },
        { name: "description", label: "Description", type: "textarea" }
      ]}
      columns={[
        { key: "name", label: "Crop" },
        { key: "category", label: "Category" },
        { key: "season", label: "Season" },
        { key: "unit", label: "Unit" },
        {
          key: "producers",
          label: "Produced By / Farms",
          render: (value) => {
            if (!value || value.length === 0) {
              return <span style={{ color: "#7a8577" }}>No farm linked yet</span>;
            }

            return (
              <ul className="farm-list-cell">
                {value.map((farm, index) => (
                  <li key={index}>{farm}</li>
                ))}
              </ul>
            );
          }
        }
      ]}
    />
  );
}