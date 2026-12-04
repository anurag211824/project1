import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { restaurantService } from "../main";
import toast from "react-hot-toast";
import { LuImagePlus, LuPlus } from "react-icons/lu";
import { authHeaders } from "../lib/auth";
import { formatINR } from "../lib/format";
import { Field, FileDrop, Input, Textarea } from "./ui/Field";
import Button from "./ui/Button";

const AddMenuItem = ({ onItemAdded }: { onItemAdded: () => void }) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const preview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image]);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setPrice("");
    setImage(null);
  };

  const handleSubmit = async () => {
    if (!name || !price || !image) {
      toast.error("Name price and image is required");
      return;
    }

    const formData = new FormData();

    formData.append("name", name);
    formData.append("description", description);
    formData.append("price", price);
    formData.append("file", image);

    try {
      setLoading(true);
      await axios.post(`${restaurantService}/api/item/new`, formData, authHeaders());

      toast.success("Item added successfully");
      resetForm();
      onItemAdded();
    } catch (error) {
      console.log(error);
      toast.error("failed to add item");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <Field label="Item name" htmlFor="item-name">
          <Input id="item-name" placeholder="e.g. Paneer tikka" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Description" htmlFor="item-desc">
          <Textarea
            id="item-desc"
            placeholder="What makes it delicious?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <Field label="Price" htmlFor="item-price">
          <Input
            id="item-price"
            type="number"
            inputMode="decimal"
            placeholder="0"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            leading={<span className="text-sm font-semibold">₹</span>}
          />
        </Field>
        <Field label="Photo">
          <FileDrop
            file={image}
            onChange={setImage}
            label="Upload item image"
            hint="A bright, close-up photo works best"
            icon={<LuImagePlus />}
          />
        </Field>
        <Button size="lg" block loading={loading} onClick={handleSubmit} icon={<LuPlus className="h-4 w-4" />}>
          {loading ? "Adding..." : "Add Item"}
        </Button>
      </div>

      {/* Live preview */}
      <aside className="hidden lg:block">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-ink-400">Customer preview</p>
        <div className="flex gap-4 rounded-3xl bg-white p-4 shadow-card ring-1 ring-line">
          <div className="min-w-0 flex-1">
            <p className="font-display text-[17px] font-semibold text-ink-900">{name || "Item name"}</p>
            <p className="mt-1 font-bold text-ink-900">{formatINR(Number(price) || 0)}</p>
            <p className="mt-2 line-clamp-3 text-[13px] text-ink-500">
              {description || "Your description shows up here."}
            </p>
          </div>
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-cream-200">
            {preview ? (
              <img src={preview} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full w-full place-items-center text-2xl text-ink-300">
                <LuImagePlus />
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};

export default AddMenuItem;
