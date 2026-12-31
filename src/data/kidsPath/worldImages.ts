import type { KidsWorldId } from "./types";
import animalsImg from "../../assets/images/kids_world_animals_1798709995835.jpg";
import foodImg from "../../assets/images/kids_world_food_1798709996597.jpg";
import familyImg from "../../assets/images/kids_world_family_1798709997811.jpg";
import natureImg from "../../assets/images/kids_world_nature_1798709996227.jpg";
import vehiclesImg from "../../assets/images/kids_world_vehicles_1798709996065.jpg";
import colorsImg from "../../assets/images/kids_world_colors_1798709996215.jpg";

export const KIDS_WORLD_IMAGES: Record<KidsWorldId, string> = {
  animals: animalsImg,
  food: foodImg,
  family: familyImg,
  nature: natureImg,
  vehicles: vehiclesImg,
  colors: colorsImg,
};
