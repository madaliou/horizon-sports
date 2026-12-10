export type CarteDish = {
  name: string
  nameEn: string
  detail: string
  detailEn: string
  price: number
  image: string
}

export type MenuKind = "DISH" | "DRINK"

export function quoteMenuItem(name: string): { name: string; price: number; kind: MenuKind } | null {
  const dish = [...dishes, ...fastFood].find((item) => item.name === name)
  if (dish) return { name: dish.name, price: dish.price, kind: "DISH" }
  const drink = [...bbBeers, ...bbSoft, ...snbBeers, ...snbSoft, ...houseDrinks, ...liquors].find((item) => item.name === name)
  if (!drink) return null
  return { name: drink.name, price: drink.price, kind: "DRINK" }
}

export type CarteDrink = {
  name: string
  nameEn: string
  detail: string
  detailEn: string
  price: number
  image: string
}

export const dishes: CarteDish[] = [
  {
    name: "Akoumé, sauce arachide",
    nameEn: "Akoumé with peanut sauce",
    detail: "Pâte de maïs et sauce d’arachide.",
    detailEn: "Corn dough with peanut sauce.",
    price: 2500,
    image: "/images/carte/akoume.jpg",
  },
  {
    name: "Fufu, sauce graine",
    nameEn: "Fufu with palm-nut sauce",
    detail: "Igname pilée, sauce de noix de palme.",
    detailEn: "Pounded yam with palm-nut sauce.",
    price: 3000,
    image: "/images/carte/fufu.jpg",
  },
  {
    name: "Ayimolou",
    nameEn: "Ayimolou",
    detail: "Riz et haricots.",
    detailEn: "Rice and beans.",
    price: 2500,
    image: "/images/carte/ayimolou.jpg",
  },
  {
    name: "Poisson braisé",
    nameEn: "Grilled fish",
    detail: "Tilapia braisé, oignon et tomate.",
    detailEn: "Grilled tilapia with onion and tomato.",
    price: 5000,
    image: "/images/carte/poisson.jpg",
  },
  {
    name: "Poulet braisé",
    nameEn: "Grilled chicken",
    detail: "Poulet grillé, servi avec de l’aloko.",
    detailEn: "Grilled chicken, served with fried plantain.",
    price: 4500,
    image: "/images/carte/poulet.jpg",
  },
  {
    name: "Ablo",
    nameEn: "Ablo",
    detail: "Galettes de maïs cuites à la vapeur.",
    detailEn: "Steamed corn cakes.",
    price: 1500,
    image: "/images/carte/ablo.jpg",
  },
  {
    name: "Koliko",
    nameEn: "Koliko",
    detail: "Igname frite, piment à côté.",
    detailEn: "Fried yam, with chili on the side.",
    price: 1500,
    image: "/images/carte/koliko.jpg",
  },
  {
    name: "Brochettes",
    nameEn: "Skewers",
    detail: "Bœuf grillé au charbon.",
    detailEn: "Charcoal-grilled beef.",
    price: 2500,
    image: "/images/carte/brochettes.jpg",
  },
]

export const fastFood: CarteDish[] = [
  {
    name: "Spaghetti bolognaise",
    nameEn: "Spaghetti bolognese",
    detail: "Sauce tomate à la viande.",
    detailEn: "Tomato and meat sauce.",
    price: 3000,
    image: "/images/carte/spaghetti-bolo.jpg",
  },
  {
    name: "Spaghetti sauté",
    nameEn: "Fried spaghetti",
    detail: "Sauté aux légumes, œuf et saucisse.",
    detailEn: "Fried with vegetables, egg and sausage.",
    price: 2500,
    image: "/images/carte/spaghetti-saute.jpg",
  },
  {
    name: "Spaghetti carbonara",
    nameEn: "Spaghetti carbonara",
    detail: "Sauce crème et lardons.",
    detailEn: "Cream sauce and bacon.",
    price: 3000,
    image: "/images/carte/spaghetti-carbonara.jpg",
  },
  {
    name: "Spaghetti au poulet",
    nameEn: "Chicken spaghetti",
    detail: "Poulet grillé et sauce tomate.",
    detailEn: "Grilled chicken and tomato sauce.",
    price: 3500,
    image: "/images/carte/spaghetti-poulet.jpg",
  },
  {
    name: "Burger bœuf",
    nameEn: "Beef burger",
    detail: "Steak, salade, tomate.",
    detailEn: "Beef patty, lettuce, tomato.",
    price: 3000,
    image: "/images/carte/burger-boeuf.jpg",
  },
  {
    name: "Cheeseburger",
    nameEn: "Cheeseburger",
    detail: "Steak et fromage fondu.",
    detailEn: "Beef patty and melted cheese.",
    price: 3500,
    image: "/images/carte/cheeseburger.jpg",
  },
  {
    name: "Burger poulet",
    nameEn: "Chicken burger",
    detail: "Poulet croustillant.",
    detailEn: "Crispy chicken.",
    price: 3000,
    image: "/images/carte/burger-poulet.jpg",
  },
  {
    name: "Shawarma poulet",
    nameEn: "Chicken shawarma",
    detail: "Poulet grillé, salade, sauce.",
    detailEn: "Grilled chicken, salad, sauce.",
    price: 2500,
    image: "/images/carte/shawarma-poulet.jpg",
  },
  {
    name: "Shawarma viande",
    nameEn: "Beef shawarma",
    detail: "Viande grillée, oignon, sauce.",
    detailEn: "Grilled beef, onion, sauce.",
    price: 2500,
    image: "/images/carte/shawarma-viande.jpg",
  },
  {
    name: "Tacos poulet",
    nameEn: "Chicken tacos",
    detail: "Galette, poulet, frites, sauce fromagère.",
    detailEn: "Tortilla, chicken, fries, cheese sauce.",
    price: 3000,
    image: "/images/carte/tacos.jpg",
  },
  {
    name: "Poulet frit",
    nameEn: "Fried chicken",
    detail: "Morceaux croustillants.",
    detailEn: "Crispy pieces.",
    price: 3500,
    image: "/images/carte/poulet-frit.jpg",
  },
  {
    name: "Nuggets",
    nameEn: "Nuggets",
    detail: "Servis avec une sauce.",
    detailEn: "Served with a sauce.",
    price: 2500,
    image: "/images/carte/nuggets.jpg",
  },
  {
    name: "Hot-dog",
    nameEn: "Hot dog",
    detail: "Saucisse, pain, sauces.",
    detailEn: "Sausage, bun, sauces.",
    price: 1500,
    image: "/images/carte/hotdog.jpg",
  },
  {
    name: "Pizza margherita",
    nameEn: "Margherita pizza",
    detail: "Tomate, mozzarella, basilic.",
    detailEn: "Tomato, mozzarella, basil.",
    price: 4000,
    image: "/images/carte/pizza.jpg",
  },
  {
    name: "Riz sauté",
    nameEn: "Fried rice",
    detail: "Riz, œuf, légumes et poulet.",
    detailEn: "Rice, egg, vegetables and chicken.",
    price: 2500,
    image: "/images/carte/riz-saute.jpg",
  },
  {
    name: "Frites",
    nameEn: "Fries",
    detail: "Portion.",
    detailEn: "A portion.",
    price: 1000,
    image: "/images/carte/frites.jpg",
  },
]

export const bbBeers: CarteDrink[] = [
  { name: "BB Pils", nameEn: "BB Pils", detail: "65 cl", detailEn: "65 cl", price: 1000, image: "/images/carte/bb-pils.jpg" },
  { name: "BB Lager", nameEn: "BB Lager", detail: "65 cl", detailEn: "65 cl", price: 1000, image: "/images/carte/bb-lager.jpg" },
  { name: "Awooyo", nameEn: "Awooyo", detail: "Brune, 65 cl", detailEn: "Brown, 65 cl", price: 1000, image: "/images/carte/awooyo.jpg" },
  { name: "Flag Spéciale", nameEn: "Flag Spéciale", detail: "65 cl", detailEn: "65 cl", price: 1000, image: "/images/carte/flag.jpg" },
  { name: "Guinness", nameEn: "Guinness", detail: "33 cl", detailEn: "33 cl", price: 1500, image: "/images/carte/guinness.jpg" },
  { name: "Beaufort Lager", nameEn: "Beaufort Lager", detail: "65 cl", detailEn: "65 cl", price: 1200, image: "/images/carte/beaufort.jpg" },
  { name: "Eku Bavaria", nameEn: "Eku Bavaria", detail: "65 cl", detailEn: "65 cl", price: 1200, image: "/images/carte/eku.jpg" },
  { name: "Castel Beer", nameEn: "Castel Beer", detail: "65 cl", detailEn: "65 cl", price: 1200, image: "/images/carte/castel.jpg" },
]

export const bbSoft: CarteDrink[] = [
  { name: "Youki Cocktail", nameEn: "Youki Cocktail", detail: "Fruits, 60 cl", detailEn: "Fruit, 60 cl", price: 500, image: "/images/carte/youki-cocktail.jpg" },
  { name: "Youki Orange", nameEn: "Youki Orange", detail: "60 cl", detailEn: "60 cl", price: 500, image: "/images/carte/youki-orange.jpg" },
  { name: "Youki Ananas", nameEn: "Youki Pineapple", detail: "60 cl", detailEn: "60 cl", price: 500, image: "/images/carte/youki-ananas.jpg" },
  { name: "Youki Mangue", nameEn: "Youki Mango", detail: "60 cl", detailEn: "60 cl", price: 500, image: "/images/carte/youki-mangue.jpg" },
  { name: "Youki Pamplemousse", nameEn: "Youki Grapefruit", detail: "60 cl", detailEn: "60 cl", price: 500, image: "/images/carte/youki-pamplemousse.jpg" },
  { name: "Youki Pompom", nameEn: "Youki Apple", detail: "Pomme, 60 cl", detailEn: "Apple, 60 cl", price: 500, image: "/images/carte/youki-pompom.jpg" },
  { name: "Youki Limonade", nameEn: "Youki Lemonade", detail: "60 cl", detailEn: "60 cl", price: 500, image: "/images/carte/youki-limonade.jpg" },
  { name: "Coca-Cola", nameEn: "Coca-Cola", detail: "33 cl", detailEn: "33 cl", price: 600, image: "/images/carte/cola.jpg" },
  { name: "Fanta", nameEn: "Fanta", detail: "33 cl", detailEn: "33 cl", price: 600, image: "/images/carte/fanta.jpg" },
  { name: "Sprite", nameEn: "Sprite", detail: "33 cl", detailEn: "33 cl", price: 600, image: "/images/carte/sprite.jpg" },
  { name: "Schweppes", nameEn: "Schweppes", detail: "Tonic, 33 cl", detailEn: "Tonic, 33 cl", price: 600, image: "/images/carte/schweppes.jpg" },
  { name: "Malta Tonic", nameEn: "Malta Tonic", detail: "33 cl", detailEn: "33 cl", price: 700, image: "/images/carte/malta.jpg" },
  { name: "XXL Energy", nameEn: "XXL Energy", detail: "33 cl", detailEn: "33 cl", price: 800, image: "/images/carte/xxl.jpg" },
]

export const snbBeers: CarteDrink[] = [
  { name: "Djama Pilsner", nameEn: "Djama Pilsner", detail: "65 cl", detailEn: "65 cl", price: 1000, image: "/images/carte/djama-pilsner.jpg" },
  { name: "Djama Lager", nameEn: "Djama Lager", detail: "65 cl", detailEn: "65 cl", price: 1000, image: "/images/carte/djama-lager.jpg" },
  { name: "Djama 228", nameEn: "Djama 228", detail: "50 cl", detailEn: "50 cl", price: 800, image: "/images/carte/djama-228.jpg" },
  { name: "Djama Panaché", nameEn: "Djama Shandy", detail: "50 cl", detailEn: "50 cl", price: 800, image: "/images/carte/djama-panache.jpg" },
  { name: "Djama Stout", nameEn: "Djama Stout", detail: "33 cl", detailEn: "33 cl", price: 1200, image: "/images/carte/djama-stout.jpg" },
  { name: "Warsteiner", nameEn: "Warsteiner", detail: "50 cl", detailEn: "50 cl", price: 1500, image: "/images/carte/warsteiner.jpg" },
  { name: "C'KOOL", nameEn: "C'KOOL", detail: "50 cl", detailEn: "50 cl", price: 800, image: "/images/carte/ckool.jpg" },
]

export const snbSoft: CarteDrink[] = [
  { name: "Chap Cocktail", nameEn: "Chap Cocktail", detail: "Fruits, 50 cl", detailEn: "Fruit, 50 cl", price: 700, image: "/images/carte/chap.jpg" },
  { name: "Bitter Lemon", nameEn: "Bitter Lemon", detail: "50 cl", detailEn: "50 cl", price: 700, image: "/images/carte/bitter-lemon.jpg" },
]

export const houseDrinks: CarteDrink[] = [
  { name: "Bissap", nameEn: "Bissap", detail: "Hibiscus, 50 cl", detailEn: "Hibiscus, 50 cl", price: 500, image: "/images/carte/bissap.jpg" },
  { name: "Gnamakoudji", nameEn: "Gnamakoudji", detail: "Gingembre, 50 cl", detailEn: "Ginger, 50 cl", price: 500, image: "/images/carte/gnamakoudji.jpg" },
]

export const liquors: CarteDrink[] = [
  { name: "Whisky", nameEn: "Whisky", detail: "Verre", detailEn: "Glass", price: 2500, image: "/images/carte/whisky.jpg" },
  { name: "Gin", nameEn: "Gin", detail: "Verre", detailEn: "Glass", price: 2000, image: "/images/carte/gin.jpg" },
  { name: "Vodka", nameEn: "Vodka", detail: "Verre", detailEn: "Glass", price: 2000, image: "/images/carte/vodka.jpg" },
  { name: "Rhum", nameEn: "Rum", detail: "Verre", detailEn: "Glass", price: 2000, image: "/images/carte/rhum.jpg" },
  { name: "Cognac", nameEn: "Cognac", detail: "Verre", detailEn: "Glass", price: 3000, image: "/images/carte/cognac.jpg" },
  { name: "Pastis", nameEn: "Pastis", detail: "Verre", detailEn: "Glass", price: 1500, image: "/images/carte/pastis.jpg" },
  { name: "Sodabi", nameEn: "Sodabi", detail: "Verre", detailEn: "Glass", price: 1000, image: "/images/carte/sodabi.jpg" },
]
