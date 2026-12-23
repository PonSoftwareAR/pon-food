import { computed, ref } from 'vue';
import type {
  CartProduct,
  CartItem,
  SelectedOption,
  PersistedCart,
} from '~/types/cart';

const CART_EXPIRATION_MS = 2 * 60 * 60 * 1000;

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>([]);
  const expiresAt = ref<number | null>(null);
  const initialized = ref(false);

  const config = useRuntimeConfig();
  const storageKey = `pon-food-${config.public.storeId}-cart`;

  // Computed
  const itemCount = computed(() =>
    items.value.reduce((total, item) => total + item.quantity, 0),
  );

  const subtotal = computed(() =>
    items.value.reduce(
      (total, item) => total + item.unitPrice * item.quantity,
      0,
    ),
  );

  const isEmpty = computed(() => items.value.length === 0);

  // Identifica una combinación específica de producto y opciones.
  function createItemId(
    product: CartProduct,
    selectedOptions: SelectedOption[],
  ) {
    const optionsKey = selectedOptions
      .map((option) => `${option.groupId}:${option.optionId}`)
      .sort()
      .join('|');

    return `${product.slug}::${optionsKey || 'base'}`;
  }

  function updateItem(
    itemId: string,
    product: CartProduct,
    selectedOptions: SelectedOption[],
    quantity: number,
  ) {
    const item = items.value.find((item) => item.id === itemId);

    if (!item || quantity < 1 || !Number.isInteger(quantity)) {
      return false;
    }

    const optionsPrice = selectedOptions.reduce(
      (total, option) => total + option.price,
      0,
    );

    item.product = product;
    item.selectedOptions = selectedOptions;
    item.unitPrice = product.price + optionsPrice;
    item.quantity = quantity;

    persist();

    return true;
  }

  // Recupera el carrito guardado.
  function initialize() {
    if (!import.meta.client || initialized.value) return;

    initialized.value = true;

    try {
      const stored = localStorage.getItem(storageKey);

      if (!stored) return;

      const persisted = JSON.parse(stored) as PersistedCart;

      if (
        !persisted.expiresAt ||
        persisted.expiresAt <= Date.now() ||
        !Array.isArray(persisted.items)
      ) {
        clearCart();
        return;
      }

      // Compatibilidad con el formato anterior del carrito.
      items.value = persisted.items
        .map((item: any) => {
          if (
            !item.product ||
            typeof item.product.slug !== 'string' ||
            typeof item.product.price !== 'number' ||
            typeof item.quantity !== 'number'
          ) {
            return null;
          }

          const selectedOptions: SelectedOption[] = Array.isArray(
            item.selectedOptions,
          )
            ? item.selectedOptions
            : [];

          const unitPrice =
            typeof item.unitPrice === 'number'
              ? item.unitPrice
              : item.product.price +
                selectedOptions.reduce(
                  (total, option) => total + option.price,
                  0,
                );

          return {
            id: item.id || createItemId(item.product, selectedOptions),
            product: item.product,
            selectedOptions,
            unitPrice,
            quantity: item.quantity,
          };
        })
        .filter((item): item is CartItem => item !== null);

      expiresAt.value = persisted.expiresAt;

      if (items.value.length === 0) {
        clearCart();
      }
    } catch (error) {
      console.error('Error al recuperar el carrito:', error);
      clearCart();
    }
  }

  // Guarda el carrito y renueva su expiración.
  function persist() {
    if (!import.meta.client) return;

    if (items.value.length === 0) {
      clearCart();
      return;
    }

    expiresAt.value = Date.now() + CART_EXPIRATION_MS;

    const persisted: PersistedCart = {
      items: items.value,
      expiresAt: expiresAt.value,
    };

    try {
      localStorage.setItem(storageKey, JSON.stringify(persisted));
    } catch (error) {
      console.error('Error al guardar el carrito:', error);
    }
  }

  // Comprueba si el carrito expiró.
  function checkExpiration() {
    if (expiresAt.value !== null && expiresAt.value <= Date.now()) {
      clearCart();
    }
  }

  // Agrega un producto o incrementa una combinación existente.
  function addItem(
    product: CartProduct,
    selectedOptions: SelectedOption[] = [],
    quantity: number = 1,
  ) {
    checkExpiration();

    if (!Number.isInteger(quantity) || quantity < 1) return;

    const itemId = createItemId(product, selectedOptions);

    const existingItem = items.value.find((item) => item.id === itemId);

    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      const unitPrice =
        product.price +
        selectedOptions.reduce((total, option) => total + option.price, 0);

      items.value.push({
        id: itemId,
        product,
        selectedOptions,
        unitPrice,
        quantity,
      });
    }

    persist();
  }

  function increaseQuantity(itemId: string) {
    checkExpiration();

    const item = items.value.find((item) => item.id === itemId);

    if (!item) return;

    item.quantity++;
    persist();
  }

  function decreaseQuantity(itemId: string) {
    checkExpiration();

    const item = items.value.find((item) => item.id === itemId);

    if (!item) return;

    if (item.quantity <= 1) {
      removeItem(itemId);
      return;
    }

    item.quantity--;
    persist();
  }

  function removeItem(itemId: string) {
    items.value = items.value.filter((item) => item.id !== itemId);

    persist();
  }

  function clearCart() {
    items.value = [];
    expiresAt.value = null;

    if (!import.meta.client) return;

    try {
      localStorage.removeItem(storageKey);
    } catch (error) {
      console.error('Error al limpiar el carrito:', error);
    }
  }

  return {
    items,
    expiresAt,
    initialized,

    itemCount,
    subtotal,
    isEmpty,

    initialize,
    persist,
    checkExpiration,
    addItem,
    updateItem,
    increaseQuantity,
    decreaseQuantity,
    removeItem,
    clearCart,
  };
});
