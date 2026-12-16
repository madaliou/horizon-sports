export type MenuLine = {
  name: string
  nameEn: string
  detail: string
  detailEn: string
  price: number
  image: string
}

export type MenuFamily = {
  id: string
  title: string
  titleEn: string
  text: string
  textEn: string
  cover: string
  items: MenuLine[]
}

export type MenuSides = {
  id: string
  title: string
  titleEn: string
  text: string
  textEn: string
  items: MenuLine[]
}

export type MenuGroup = {
  id: string
  title: string
  titleEn: string
  heading: boolean
  split: boolean
  items: MenuLine[]
}

export type MenuHouse = {
  id: string
  title: string
  titleEn: string
  text: string
  textEn: string
  wide: boolean
  groups: MenuGroup[]
}

export type PublishedMenu = {
  families: MenuFamily[]
  sides: MenuSides | null
  houses: MenuHouse[]
}

export type AdminMenuItem = {
  id: string
  nameFr: string
  nameEn: string
  detailFr: string
  detailEn: string
  price: number
  image: string
}

export type AdminMenuSection = {
  id: string
  part: "RESTAURANT" | "BAR"
  block: "FAMILY" | "SIDES" | "DRINKS"
  house: string | null
  houseTitleFr: string
  houseTitleEn: string
  houseTextFr: string
  houseTextEn: string
  titleFr: string
  titleEn: string
  textFr: string
  textEn: string
  cover: string
  wide: boolean
  heading: boolean
  split: boolean
  items: AdminMenuItem[]
}
