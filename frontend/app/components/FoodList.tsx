
"use client";

import { useMemo, useState } from "react";

type Food = {
  id: number;
  name: string;
  description: string | null;
  category: {
    name: string;
  } | null;
  nutrients: {
    calories: number;
    protein: number;
    carbohydrates: number;
    fat: number;
  } | null;
};

export default function FoodList({ foods }: { foods: Food[] }) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("همه");

  // استخراج دسته‌بندی‌های موجود در دیتابیس
  const categories = useMemo(() => {
    const names = foods
      .map((food) => food.category?.name)
      .filter((name): name is string => Boolean(name));

    return ["همه", ...Array.from(new Set(names))];
  }, [foods]);

  // فیلتر هم‌زمان بر اساس نام و دسته‌بندی
  const filteredFoods = useMemo(() => {
    const query = search.trim().toLowerCase();

    return foods.filter((food) => {
      const matchesSearch = food.name.toLowerCase().includes(query);

      const matchesCategory =
        selectedCategory === "همه" ||
        food.category?.name === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [foods, search, selectedCategory]);

  return (
    <div>
      {/* جست‌وجوی غذا */}
      <div className="mb-6">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="نام غذای موردنظر را جست‌وجو کن..."
          aria-label="جست‌وجوی غذا"
          className="w-full rounded-xl border border-border bg-white px-5 py-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
        />
      </div>

      {/* فیلتر دسته‌بندی */}
      <div className="mb-8 flex flex-wrap gap-2">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setSelectedCategory(category)}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              selectedCategory === category
                ? "bg-primary text-white shadow-md"
                : "border border-border bg-white text-muted hover:border-primary hover:text-primary"
            }`}
          >
            {category === "همه" ? "همه غذاها" : category}
          </button>
        ))}
      </div>

      {/* تعداد نتایج */}
      <p className="mb-5 text-sm text-muted">
        نمایش {filteredFoods.length.toLocaleString("fa-IR")} مورد از{" "}
        {foods.length.toLocaleString("fa-IR")} غذا
      </p>

      {/* کارت‌های غذا */}
      {filteredFoods.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredFoods.map((food) => (
            <article
              key={food.id}
              className="rounded-2xl border border-border bg-white p-5 transition duration-300 hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-foreground">
                    {food.name}
                  </h3>

                  <p className="mt-2 text-xs text-muted">
                    {food.category?.name ?? "بدون دسته‌بندی"}
                  </p>
                </div>

                <span className="rounded-lg bg-primary-light px-3 py-1 text-xs font-bold text-primary-dark">
                  غذا
                </span>
              </div>

              <div className="mt-6 rounded-xl bg-surface-muted p-4">
                <p className="text-xs text-muted">
                  انرژی در هر ۱۰۰ گرم
                </p>

                <p className="mt-2 text-2xl font-extrabold text-primary">
                  {Number(
                    food.nutrients?.calories ?? 0
                  ).toLocaleString("fa-IR")}

                  <span className="mr-1 text-xs font-medium text-muted">
                    کیلوکالری
                  </span>
                </p>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-xs text-muted">پروتئین</p>
                  <p className="mt-1 text-sm font-bold">
                    {Number(
                      food.nutrients?.protein ?? 0
                    ).toLocaleString("fa-IR")}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted">کربوهیدرات</p>
                  <p className="mt-1 text-sm font-bold">
                    {Number(
                      food.nutrients?.carbohydrates ?? 0
                    ).toLocaleString("fa-IR")}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted">چربی</p>
                  <p className="mt-1 text-sm font-bold">
                    {Number(
                      food.nutrients?.fat ?? 0
                    ).toLocaleString("fa-IR")}
                  </p>
                </div>
              </div>

              <p className="mt-4 border-t border-border pt-3 text-center text-xs text-muted">
                مقادیر در هر ۱۰۰ گرم، بر حسب گرم
              </p>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-surface-muted p-10 text-center">
          <p className="text-3xl">🔎</p>

          <p className="mt-4 font-semibold text-foreground">
            غذایی با این مشخصات پیدا نشد.
          </p>

          <p className="mt-2 text-sm text-muted">
            عبارت جست‌وجو یا دسته‌بندی را تغییر بده.
          </p>
        </div>
      )}
    </div>
  );
}
