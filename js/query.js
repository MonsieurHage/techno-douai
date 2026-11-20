// Requête Overpass unique, partagée par le jeu (navigateur) et tools/fetch-osm.mjs (Node)
import { CONFIG } from './config.js';

const ins = CONFIG.inseeCity, num = CONFIG.college.numero, rue = CONFIG.college.rue;

export const QUERY = `[out:json][timeout:240];
area["ref:INSEE"="${ins}"]["boundary"="administrative"]->.a;
(
  rel["ref:INSEE"="${ins}"]["boundary"="administrative"];
  way["building"](area.a);
  rel["building"](area.a);
  way["amenity"~"^(school|college|place_of_worship)$"](area.a);
  rel["amenity"~"^(school|college|place_of_worship)$"](area.a);
  way["historic"](area.a);
  rel["historic"](area.a);
  way["man_made"="tower"](area.a);
  rel["man_made"="tower"](area.a);
  way["tower:type"](area.a);
  way["highway"](area.a);
  way["railway"~"^(rail|light_rail|subway|tram|disused)$"](area.a);
  way["railway"~"^(station|platform|train_station_entrance)$"](area.a);
  way["public_transport"="platform"](area.a);
  way["landuse"="railway"](area.a);
  way["waterway"~"river|canal|stream"](area.a);
  way["natural"="water"](area.a);
  rel["natural"="water"](area.a);
  way["landuse"~"grass|forest|meadow|recreation_ground|cemetery|village_green"](area.a);
  rel["landuse"~"grass|forest|meadow|recreation_ground|cemetery|village_green"](area.a);
  way["leisure"~"park|garden|pitch|playground"](area.a);
  rel["leisure"~"park|garden|pitch|playground"](area.a);
  way["shop"](area.a);
  node["shop"](area.a);
  node["amenity"](area.a);
  node["historic"](area.a);
  node["tourism"](area.a);
  node["railway"~"^(station|train_station_entrance)$"](area.a);
  node["natural"="tree"](area.a);
  node["highway"~"crossing|traffic_signals"](area.a);
  nwr["addr:housenumber"="${num}"]["addr:street"~"${rue}",i](area.a);
);
out geom;`;
