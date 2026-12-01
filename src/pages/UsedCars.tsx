import VehicleInventory from "@/components/VehicleInventory";

export default function UsedCars() {
  return (
    <VehicleInventory
      kind="used"
      eyebrow="Pre-owned inventory"
      title="Used vehicles, clearly listed"
      description="Explore current pre-owned inventory, review vehicle details, and contact our team about a specific listing."
    />
  );
}
