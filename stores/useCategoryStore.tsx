import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api } from "@/lib/api";

interface ServiceSubcategory {
  id: number;
  name: string;
  category_id: number;
}

interface Category {
  id: number;
  name: string;
  /** Категории привязаны к офису (одно название — своя запись в каждом офисе). */
  office_id?: number;
  subcategories?: ServiceSubcategory[];
}

interface CategoryState {
  categories: Category[];
  fetchCategories: () => Promise<void>;
  clearCategories: () => void;
  updateCategories: (
    updater: Category[] | ((prev: Category[]) => Category[])
  ) => void;
  // Методы для работы с подкатегориями
  createSubcategory: (subcategoryData: { name: string; category_id: number }) => Promise<void>;
  deleteSubcategory: (subcategoryId: number) => Promise<void>;
}

export const useCategoryStore = create<CategoryState>()(
  persist(
    (set, get) => ({
      categories: [],

      fetchCategories: async () => {
        try {
          const { data } = await api.get<Category[]>("/service-categories");
          set({ categories: data });
        } catch (error) {
          console.error("Ошибка загрузки категорий:", error);
        }
      },

      clearCategories: () => set({ categories: [] }),

      updateCategories: (updater) =>
        set((state) => ({
          categories:
            typeof updater === "function"
              ? updater(state.categories)
              : updater,
        })),

      // Методы для работы с подкатегориями
      createSubcategory: async (subcategoryData) => {
        try {
          await api.post("/service-categories/subcategories", subcategoryData);
        } catch (error) {
          console.error("Ошибка создания подкатегории:", error);
          throw error;
        }
        await get().fetchCategories();
      },

      deleteSubcategory: async (subcategoryId) => {
        try {
          await api.delete(`/service-categories/subcategories/${subcategoryId}`);
        } catch (error) {
          console.error("Ошибка удаления подкатегории:", error);
          throw error;
        }
        await get().fetchCategories();
      },
    }),
    {
      name: "categories-storage", // ключ для localStorage
    }
  )
);
