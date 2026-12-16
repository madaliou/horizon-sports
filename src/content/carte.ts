export type CarteDish = {
  name: string
  nameEn: string
  detail: string
  detailEn: string
  price: number
  image: string
}

export type CarteDrink = {
  name: string
  nameEn: string
  detail: string
  detailEn: string
  price: number
  image: string
}

export const sideDishes: CarteDish[] = [
  {
    name: "Frites",
    nameEn: "Fries",
    detail: "Portion, à choisir avec le plat.",
    detailEn: "A portion, chosen with the dish.",
    price: 1000,
    image: "/images/carte/frites.jpg",
  },
  {
    name: "Alloco",
    nameEn: "Alloco",
    detail: "Banane plantain frite.",
    detailEn: "Fried plantain.",
    price: 1000,
    image: "/images/carte/alloco.jpg",
  },
  {
    name: "Pommes sautées",
    nameEn: "Sautéed potatoes",
    detail: "Pommes de terre dorées.",
    detailEn: "Golden potatoes.",
    price: 1500,
    image: "/images/carte/pommes.jpg",
  },
  {
    name: "Salade",
    nameEn: "Salad",
    detail: "Laitue, tomate, concombre, oignon.",
    detailEn: "Lettuce, tomato, cucumber, onion.",
    price: 1000,
    image: "/images/carte/salade.jpg",
  },
  {
    name: "Riz blanc",
    nameEn: "White rice",
    detail: "Riz nature, à choisir avec le plat.",
    detailEn: "Plain rice, chosen with the dish.",
    price: 1500,
    image: "/images/carte/riz-blanc.jpg",
  },
  {
    name: "Riz gras",
    nameEn: "Tomato rice",
    detail: "Riz à la tomate, à choisir avec le plat.",
    detailEn: "Tomato rice, chosen with the dish.",
    price: 2500,
    image: "/images/carte/riz-gras-nature.jpg",
  },
  {
    name: "Riz cantonais",
    nameEn: "Cantonese rice",
    detail: "Œuf, jambon, petits pois et carottes.",
    detailEn: "Egg, ham, peas and carrots.",
    price: 2500,
    image: "/images/carte/riz-cantonais.jpg",
  },
  {
    name: "Riz sauté",
    nameEn: "Fried rice",
    detail: "Riz, œuf, légumes et poulet.",
    detailEn: "Rice, egg, vegetables and chicken.",
    price: 2500,
    image: "/images/carte/riz-saute.jpg",
  },
]

export const menuGroups = [
  {
    id: "chawarmas" as const,
    cover: "/images/carte/shawarma-poulet.jpg",
    items: [
      {
        name: "Shawarma poulet",
        nameEn: "Chicken shawarma",
        detail: "Garniture : salade, oignon, sauce.",
        detailEn: "Topping: salad, onion, sauce.",
        price: 2500,
        image: "/images/carte/shawarma-poulet.jpg",
      },
      {
        name: "Shawarma viande",
        nameEn: "Beef shawarma",
        detail: "Garniture : salade, oignon, sauce.",
        detailEn: "Topping: salad, onion, sauce.",
        price: 2500,
        image: "/images/carte/shawarma-viande.jpg",
      },
    ],
  },
  {
    id: "burgers" as const,
    cover: "/images/carte/cheeseburger.jpg",
    items: [
      {
        name: "Burger bœuf",
        nameEn: "Beef burger",
        detail: "Garniture : salade, tomate, sauce.",
        detailEn: "Topping: lettuce, tomato, sauce.",
        price: 3000,
        image: "/images/carte/burger-boeuf.jpg",
      },
      {
        name: "Cheeseburger",
        nameEn: "Cheeseburger",
        detail: "Garniture : salade, tomate, fromage.",
        detailEn: "Topping: lettuce, tomato, cheese.",
        price: 3500,
        image: "/images/carte/cheeseburger.jpg",
      },
      {
        name: "Burger poulet",
        nameEn: "Chicken burger",
        detail: "Garniture : salade, tomate, poulet croustillant.",
        detailEn: "Topping: lettuce, tomato, crispy chicken.",
        price: 3000,
        image: "/images/carte/burger-poulet.jpg",
      },
    ],
  },
  {
    id: "chicken" as const,
    cover: "/images/carte/poulet-entier.jpg",
    items: [
      {
        name: "Poulet frit",
        nameEn: "Fried chicken",
        detail: "Morceaux croustillants, sauce à côté.",
        detailEn: "Crispy pieces, sauce on the side.",
        price: 3500,
        image: "/images/carte/poulet-frit.jpg",
      },
      {
        name: "Poulet braisé",
        nameEn: "Grilled chicken",
        detail: "Cuisse braisée, oignon et piment.",
        detailEn: "Grilled thigh, onion and pepper.",
        price: 4500,
        image: "/images/carte/poulet-seul.jpg",
      },
      {
        name: "Poulet rôti",
        nameEn: "Roast chicken",
        detail: "Demi-poulet rôti.",
        detailEn: "Half roast chicken.",
        price: 5000,
        image: "/images/carte/poulet-roti.jpg",
      },
      {
        name: "Ailes de poulet",
        nameEn: "Chicken wings",
        detail: "Ailes grillées.",
        detailEn: "Grilled wings.",
        price: 3000,
        image: "/images/carte/ailes-poulet.jpg",
      },
      {
        name: "Nuggets",
        nameEn: "Nuggets",
        detail: "Servis avec une sauce.",
        detailEn: "Served with a sauce.",
        price: 2500,
        image: "/images/carte/nuggets.jpg",
      },
    ],
  },
  {
    id: "pintade" as const,
    cover: "/images/carte/pintade-entiere.jpg",
    items: [
      {
        name: "Pintade braisée",
        nameEn: "Grilled guinea fowl",
        detail: "Demi-pintade braisée, oignon et piment.",
        detailEn: "Half grilled guinea fowl, onion and pepper.",
        price: 6500,
        image: "/images/carte/pintade-braise.jpg",
      },
      {
        name: "Pintade rôtie",
        nameEn: "Roast guinea fowl",
        detail: "Demi-pintade rôtie.",
        detailEn: "Half roast guinea fowl.",
        price: 6500,
        image: "/images/carte/pintade-rotie.jpg",
      },
    ],
  },
  {
    id: "grill" as const,
    cover: "/images/carte/grillades-douces.jpg",
    items: [
      {
        name: "Brochette de bœuf",
        nameEn: "Beef skewer",
        detail: "Viande et oignon.",
        detailEn: "Beef and onion.",
        price: 2500,
        image: "/images/carte/brochettes.jpg",
      },
      {
        name: "Brochette de poulet",
        nameEn: "Chicken skewer",
        detail: "Poulet, oignon et poivron.",
        detailEn: "Chicken, onion and pepper.",
        price: 2500,
        image: "/images/carte/brochette-poulet.jpg",
      },
      {
        name: "Poisson braisé",
        nameEn: "Grilled fish",
        detail: "Poisson entier, oignon et piment.",
        detailEn: "Whole fish, onion and pepper.",
        price: 5000,
        image: "/images/carte/poisson.jpg",
      },
    ],
  },
  {
    id: "pastas" as const,
    cover: "/images/carte/pates-douce.jpg",
    items: [
      {
        name: "Spaghetti bolognaise",
        nameEn: "Spaghetti bolognese",
        detail: "Sauce tomate à la viande.",
        detailEn: "Tomato and meat sauce.",
        price: 3000,
        image: "/images/carte/pates-douce.jpg",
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
    ],
  },
  {
    id: "pizzas" as const,
    cover: "/images/carte/pizza.jpg",
    items: [
      {
        name: "Pizza margherita",
        nameEn: "Margherita pizza",
        detail: "Tomate, mozzarella, basilic.",
        detailEn: "Tomato, mozzarella, basil.",
        price: 4000,
        image: "/images/carte/pizza.jpg",
      },
      {
        name: "Pizza reine",
        nameEn: "Ham and mushroom pizza",
        detail: "Jambon, champignons, mozzarella.",
        detailEn: "Ham, mushrooms, mozzarella.",
        price: 5000,
        image: "/images/carte/pizza-reine.jpg",
      },
      {
        name: "Pizza royale",
        nameEn: "Royal pizza",
        detail: "Jambon, champignons, olives.",
        detailEn: "Ham, mushrooms, olives.",
        price: 5500,
        image: "/images/carte/pizza-reine.jpg",
      },
      {
        name: "Pizza napolitaine",
        nameEn: "Neapolitan pizza",
        detail: "Anchois, olives, câpres.",
        detailEn: "Anchovies, olives, capers.",
        price: 5000,
        image: "/images/carte/pizza.jpg",
      },
      {
        name: "Pizza quatre saisons",
        nameEn: "Four seasons pizza",
        detail: "Jambon, champignons, artichaut, olives.",
        detailEn: "Ham, mushrooms, artichoke, olives.",
        price: 5500,
        image: "/images/carte/pizza-reine.jpg",
      },
      {
        name: "Pizza quatre fromages",
        nameEn: "Four-cheese pizza",
        detail: "Mozzarella et trois autres fromages.",
        detailEn: "Mozzarella and three other cheeses.",
        price: 5500,
        image: "/images/carte/pizza-fromages.jpg",
      },
      {
        name: "Pizza végétarienne",
        nameEn: "Vegetable pizza",
        detail: "Poivron, champignons, olive, tomate.",
        detailEn: "Pepper, mushrooms, olive, tomato.",
        price: 4500,
        image: "/images/carte/pizza-vege.jpg",
      },
      {
        name: "Pizza espagnole",
        nameEn: "Spanish pizza",
        detail: "Chorizo, poivron, olives.",
        detailEn: "Chorizo, pepper, olives.",
        price: 5500,
        image: "/images/carte/pizza-viande.jpg",
      },
      {
        name: "Pizza poulet",
        nameEn: "Chicken pizza",
        detail: "Poulet, poivron, mozzarella.",
        detailEn: "Chicken, pepper, mozzarella.",
        price: 5000,
        image: "/images/carte/pizza-poulet.jpg",
      },
      {
        name: "Pizza viande",
        nameEn: "Beef pizza",
        detail: "Viande hachée, oignon, mozzarella.",
        detailEn: "Ground beef, onion, mozzarella.",
        price: 5500,
        image: "/images/carte/pizza-viande.jpg",
      },
      {
        name: "Pizza hawaïenne",
        nameEn: "Hawaiian pizza",
        detail: "Jambon et ananas.",
        detailEn: "Ham and pineapple.",
        price: 5000,
        image: "/images/carte/pizza-reine.jpg",
      },
      {
        name: "Pizza thon",
        nameEn: "Tuna pizza",
        detail: "Thon, oignon, olives.",
        detailEn: "Tuna, onion, olives.",
        price: 5000,
        image: "/images/carte/pizza.jpg",
      },
      {
        name: "Pizza pepperoni",
        nameEn: "Pepperoni pizza",
        detail: "Pepperoni et mozzarella.",
        detailEn: "Pepperoni and mozzarella.",
        price: 5000,
        image: "/images/carte/pizza-viande.jpg",
      },
      {
        name: "Pizza mexicaine",
        nameEn: "Mexican pizza",
        detail: "Viande hachée, poivron, piment.",
        detailEn: "Ground beef, pepper, chili.",
        price: 5500,
        image: "/images/carte/pizza-viande.jpg",
      },
      {
        name: "Pizza orientale",
        nameEn: "Merguez pizza",
        detail: "Merguez, poivron, oignon.",
        detailEn: "Merguez sausage, pepper, onion.",
        price: 5500,
        image: "/images/carte/pizza-viande.jpg",
      },
      {
        name: "Calzone",
        nameEn: "Calzone",
        detail: "Jambon, champignons, fromage, pliée.",
        detailEn: "Ham, mushrooms, cheese, folded.",
        price: 5500,
        image: "/images/carte/pizza-reine.jpg",
      },
    ],
  },
  {
    id: "snack" as const,
    cover: "/images/carte/tacos.jpg",
    items: [
      {
        name: "Tacos poulet",
        nameEn: "Chicken tacos",
        detail: "Garniture : poulet, frites, sauce fromagère.",
        detailEn: "Topping: chicken, fries, cheese sauce.",
        price: 3000,
        image: "/images/carte/tacos.jpg",
      },
      {
        name: "Hot-dog",
        nameEn: "Hot dog",
        detail: "Garniture : saucisse, sauces.",
        detailEn: "Topping: sausage, sauces.",
        price: 1500,
        image: "/images/carte/hotdog.jpg",
      },
    ],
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
