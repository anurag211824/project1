import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { LuEye, LuEyeOff, LuPlus, LuTrash2, LuUtensilsCrossed } from "react-icons/lu";
import type { IMenuItem } from "../types";
import { restaurantService } from "../main";
import { useAppData } from "../context/AppContext";
import { useCartActions, useCartQuantities } from "../hooks/useCartActions";
import { authHeaders } from "../lib/auth";
import { formatINR } from "../lib/format";
import { fadeUp, stagger } from "../lib/motion";
import SmartImage from "./ui/SmartImage";
import QuantityStepper from "./ui/QuantityStepper";
import ConfirmDialog from "./ui/ConfirmDialog";
import EmptyState from "./ui/EmptyState";
import Badge from "./ui/Badge";

interface MenuItemsProps {
  items: IMenuItem[];
  onItemDeleted: () => void;
  isSeller: boolean;
}

/* ---------------- Customer card ---------------- */

const FoodCard = ({ item, quantity }: { item: IMenuItem; quantity: number }) => {
  const { isAuth } = useAppData();
  const navigate = useNavigate();
  const { busyId, add, increase, decrease } = useCartActions();
  const busy = busyId === item._id;

  const onAdd = () => {
    if (!isAuth) {
      navigate("/login", { state: { from: `/restaurant/${item.restaurantId}` } });
      return;
    }
    add(item.restaurantId, item._id);
  };

  return (
    <motion.article
      variants={fadeUp}
      className={`flex gap-4 rounded-3xl bg-white p-4 shadow-card ring-1 ring-line transition-shadow hover:shadow-lift ${
        !item.isAvailable ? "opacity-75" : ""
      }`}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="font-display text-[17px] font-semibold leading-snug text-ink-900">{item.name}</h3>
        <p className="mt-1 text-[15px] font-bold text-ink-900">{formatINR(item.price)}</p>
        {item.description && (
          <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink-500">{item.description}</p>
        )}
        {!item.isAvailable && (
          <span className="mt-auto pt-3">
            <Badge tone="ink">Currently unavailable</Badge>
          </span>
        )}
      </div>

      <div className="relative w-28 shrink-0 sm:w-32">
        <div className="aspect-square overflow-hidden rounded-2xl bg-cream-200">
          <SmartImage
            src={item.image}
            alt={item.name}
            className={`h-full w-full object-cover ${!item.isAvailable ? "grayscale" : ""}`}
          />
        </div>
        {item.isAvailable && (
          <div className="absolute -bottom-3 left-1/2 -translate-x-1/2">
            <AnimatePresence mode="wait" initial={false}>
              {quantity > 0 ? (
                <motion.div
                  key="stepper"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                >
                  <QuantityStepper
                    size="sm"
                    value={quantity}
                    loading={busy}
                    onIncrease={() => increase(item._id)}
                    onDecrease={() => decrease(item._id)}
                  />
                </motion.div>
              ) : (
                <motion.button
                  key="add"
                  type="button"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  whileTap={{ scale: 0.92 }}
                  disabled={busy}
                  onClick={onAdd}
                  className="inline-flex h-9 items-center gap-1 rounded-full bg-white px-5 text-sm font-extrabold uppercase tracking-wide text-brand-600 shadow-card ring-1 ring-brand-200 transition-colors hover:bg-brand-50 disabled:opacity-60"
                >
                  {busy ? "…" : (
                    <>
                      Add <LuPlus className="h-3.5 w-3.5" />
                    </>
                  )}
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.article>
  );
};

/* ---------------- Seller card ---------------- */

const SellerItemCard = ({
  item,
  onToggle,
  onDelete,
  busy,
}: {
  item: IMenuItem;
  onToggle: () => void;
  onDelete: () => void;
  busy: boolean;
}) => (
  <motion.article
    variants={fadeUp}
    layout="position"
    className="flex gap-4 rounded-3xl bg-white p-3 shadow-card ring-1 ring-line"
  >
    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-cream-200">
      <SmartImage
        src={item.image}
        alt={item.name}
        className={`h-full w-full object-cover ${!item.isAvailable ? "grayscale brightness-90" : ""}`}
      />
    </div>
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex items-start justify-between gap-2">
        <h3 className="truncate font-semibold text-ink-900">{item.name}</h3>
        <span className="shrink-0 font-bold text-ink-900">{formatINR(item.price)}</span>
      </div>
      {item.description && <p className="mt-0.5 line-clamp-1 text-xs text-ink-500">{item.description}</p>}
      <div className="mt-auto flex items-center justify-between gap-2 pt-2">
        <button
          type="button"
          onClick={onToggle}
          disabled={busy}
          className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors disabled:opacity-50 ${
            item.isAvailable
              ? "bg-basil-50 text-basil-700 hover:bg-basil-100"
              : "bg-ink-100 text-ink-600 hover:bg-ink-200"
          }`}
        >
          {item.isAvailable ? <LuEye className="h-3.5 w-3.5" /> : <LuEyeOff className="h-3.5 w-3.5" />}
          {item.isAvailable ? "Available" : "Hidden"}
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${item.name}`}
          className="grid h-8 w-8 place-items-center rounded-full text-ink-400 transition-colors hover:bg-red-50 hover:text-red-600"
        >
          <LuTrash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  </motion.article>
);

/* ---------------- List ---------------- */

const MenuItems = ({ items, onItemDeleted, isSeller }: MenuItemsProps) => {
  const [loadingItemId, setLoadingItemId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<IMenuItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async (itemId: string) => {
    try {
      setDeleting(true);
      await axios.delete(`${restaurantService}/api/item/${itemId}`, authHeaders());

      toast.success("Item deleted");
      onItemDeleted();
    } catch (error) {
      console.log(error);
      toast.error("Failed to delete item");
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  };

  const toggleAvailiblity = async (itemId: string) => {
    try {
      setLoadingItemId(itemId);
      const { data } = await axios.put(`${restaurantService}/api/item/status/${itemId}`, {}, authHeaders());

      toast.success(data.message);
      onItemDeleted();
    } catch (error) {
      console.log(error);
      toast.error("Failed to update status");
    } finally {
      setLoadingItemId(null);
    }
  };

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<LuUtensilsCrossed />}
        title={isSeller ? "Your menu is empty" : "No dishes yet"}
        description={
          isSeller
            ? "Add your first dish from the Add item tab and it will show up here."
            : "This kitchen hasn't published its menu yet. Check back soon."
        }
      />
    );
  }

  if (isSeller) {
    return (
      <>
        <motion.div
          variants={stagger(0.04)}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3"
        >
          {items.map((item) => (
            <SellerItemCard
              key={item._id}
              item={item}
              busy={loadingItemId === item._id}
              onToggle={() => toggleAvailiblity(item._id)}
              onDelete={() => setPendingDelete(item)}
            />
          ))}
        </motion.div>
        <ConfirmDialog
          open={!!pendingDelete}
          title="Delete this item?"
          description={
            <>
              <b className="text-ink-800">{pendingDelete?.name}</b> will be removed from your menu. This can't be
              undone.
            </>
          }
          confirmLabel="Delete item"
          icon={<LuTrash2 />}
          loading={deleting}
          onConfirm={() => pendingDelete && handleDelete(pendingDelete._id)}
          onClose={() => !deleting && setPendingDelete(null)}
        />
      </>
    );
  }

  return <CustomerMenu items={items} />;
};

const CustomerMenu = ({ items }: { items: IMenuItem[] }) => {
  const quantities = useCartQuantities();
  return (
    <motion.div
      variants={stagger(0.04)}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 gap-x-5 gap-y-5 lg:grid-cols-2"
    >
      {items.map((item) => (
        <FoodCard key={item._id} item={item} quantity={quantities.get(item._id) || 0} />
      ))}
    </motion.div>
  );
};

export default MenuItems;
