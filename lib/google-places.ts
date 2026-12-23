/**
 * The Google Maps page of each cafe, by "name, address" as they are stored.
 * Searching by text opens a bare address, a list with ads for other cafes, or
 * even directions; the place ID always opens the cafe.
 *
 * Without an entry, or after editing the name or address, the map shows the
 * address alone and the link searches by name.
 *
 * Left out on purpose: Barra B, which Google only knows as the bakery it shares
 * the shop with. Justicia Café's second branch has no page: it's the building.
 *
 * To add one: https://developers.google.com/maps/documentation/places/web-service/place-id
 */
const googlePlaceIds: Record<string, string> = {
  "901 Café, General del Canto 284, Providencia": "ChIJFXuMkD_PYpYRiG8b6x-pPsc",
  "Área café, Victoria subercaseaux 295, Stgo centro":
    "ChIJZaMjQ1XFYpYRz-VyHAkgV3c",
  "Artemisa Coffee Cocktail Bar, Tajamar 287, Las Condes":
    "ChIJqUxcVQDPYpYRJj9C685Rqo4",
  "Aura Café, Centro comercial MUT, nivel -1 Av. Apoquindo 2730":
    "ChIJ9TVoXADPYpYRiq2N2DEieAY",
  "Banana Café, Monjitas 292, stgo": "ChIJoctqWwDFYpYRcpCWqrs8TWE",
  "Black Mamba, Eliodoro Yáñez 1228, Local 104, Providencia":
    "ChIJH-rOKsfFYpYRiamjGa9guSA",
  "Blue Bird Café, Bicentenario 3883, Vitacura": "ChIJmWDJ9BvPYpYRHWGwwwQCW9Q",
  "Blue Bird Café, Perez Valenzuela 1371, Providencia":
    "ChIJIYB0JIPPYpYR4bQfI6kbNf4",
  "Café Magnolio, Luis Thayer Ojeda 1872, Providencia":
    "ChIJiZPcfADPYpYRZ4vjeBi8JCI",
  "Café Marelli, Bulnes 997, San Bernardo": "ChIJsWAvWQDZYpYRu1PoTRJeZe8",
  "Café Nori, Calle ecuador 118, Viña del mar": "ChIJV26WSQDdiZYR52F8CZIq0GU",
  "Café Prensa, Triana 847, Providencia": "ChIJI7QrWrHFYpYRJxn0n7czDRU",
  "Café Triciclo, Santo Domingo 598, Santiago Centro":
    "ChIJNQc7K3zFYpYRsUUTlymfMqY",
  "Cafetería Odisea, Alameda 115-117 📍": "ChIJ7-cRCgDFYpYR_UfzvTeJCbg",
  "Cafetería Seis Siete Ocho, Irarrázaval 3601, Ñuñoa":
    "ChIJf5ovslHPYpYRxXNt3ykSrL0",
  "Cafetería Seis Siete Ocho, Inglaterra 0895 Local 102, Temuco":
    "ChIJ6VNQJH_TFJYRRUdMAu_lfyk",
  "CAFFE EL MURO, Francisco Noguera 18, Providencia":
    "ChIJNxgNvynPYpYR9X5frIVS7Sw",
  "Capricho Verde, Malaquías Concha 0352, Providencia":
    "ChIJ150kNMbFYpYRgbQxhJAaSoI",
  "Casa Cien Café, San Ignacio de Loyola 89, Santiago Centro":
    "ChIJYeV_v3vPYpYR48woSeJXl38",
  "Coete Café, Luis Thayer Ojeda 0139,": "ChIJoz8lL4rPYpYRh-LGLj_OgDM",
  "Coete Café, Av Nueva Providencia 1955": "ChIJOWzJuQzPYpYRjo-_PVruyK4",
  "Coete Café, Chacabuco 1159, Concepción": "ChIJd3GiyAu1aZYRWjcQ1pvbHUA",
  "Coffee Culture Coffee Roasters, General Ordóñez 199, Maipú":
    "ChIJsYN_v9TcYpYRa0phG-Btth4",
  "Dosis Coffee Lab, General Salvo 20, Providencia":
    "ChIJZcPYfQDFYpYRBtE6daGJdic",
  "Dosis Coffee Lab, Condell 494, Providencia": "ChIJV3CwAADFYpYRhrTCtDaHp4k",
  "Draga Coffee Co., Huelén 71, Providencia": "ChIJXfz1LQDFYpYROIJzaic4C5k",
  "Draga Coffee Co., Román Díaz 56, Providencia": "ChIJzRzv7aPFYpYR6h3nIBBqcko",
  "Félix Café, Coyancura 2223, Providencia": "ChIJITheVqnPYpYRGd0DoFjprak",
  "Fome Café, Amunategui 49, Santiago": "ChIJFxgFKQDFYpYRHaUkT7Uf_DY",
  "Gena Coffee, José Domingo cañas 2183 local 2": "ChIJ2aHm4ZLPYpYRGwdHReJfPHs",
  "ID Coffee, Caupolicán 521, Barrio Italia.": "ChIJ37-MWgzFYpYRjJARBUORhrI",
  "José & José, Merced 349, Local 08, Santiago Centro":
    "ChIJzcXpI27FYpYRYHddtTWCf8g",
  "Justicia Café, Biblioteca Nacional, Santiago Centro":
    "ChIJMzPM2KPPYpYR1X3_0wgCqP4",
  "Justicia Café, Casa Central U. de Chile, Santiago Centro":
    "ChIJmWiMaajFYpYRN0JWc6XL4mQ",
  "La Foresta Coffee & Cakes, Dr. Carlos Charlín 1480, Providencia":
    "ChIJC6zhNbvPYpYRsI0qhyNRNbg",
  "La Huérfana, Palacio Pereira, Huérfanos 1515, Santiago Centro":
    "ChIJv8x1fFHEYpYR7AFrp7WOfgM",
  "Lover Cafetería, Apoquindo 4615, Las Condes": "ChIJVfxyeQDPYpYRiacWz1pEsWQ",
  "Maña Café, Bombero Salas #1361, Santiago": "ChIJb0C3l87FYpYRbHgv3itKrNA",
  "Milk Coffee Bar, El Bosque Norte 220, Las Condes":
    "ChIJRa6cvEHPYpYRoY1GyxJRoRY",
  "Mirlo, Eliodoro Yáñez 961, Providencia": "ChIJi89D0fPFYpYRj-k92KRh1jk",
  "MTC [more than coffee], Avenida comercio 2241 local 17, Pichilemu":
    "ChIJjYklEQ5XYZYR2RCOJDDBRuY",
  "Ona Café, Carlos Antúnez 2616, Providencia": "ChIJ76uLwfnPYpYRVue6HqQmEAY",
  "Pascucci, Portal Bulnes 419 Plaza de Armas, Santiago":
    "ChIJp7CnH77FYpYRlvdlm3ha5GI",
  "Pascucci, Av. Apoquindo 2730, MUT Mercado Urbano Tobalaba,":
    "ChIJiX_bQfHFYpYReutvGwXUM0w",
  "Patonejo, Hamburgo 1818, Ñuñoa": "ChIJ6TNWDgDPYpYRR3rC09lGNQ8",
  "Patonejo, Villaseca 439, Ñuñoa": "ChIJKXTqQQDPYpYR4chdOTPgz3U",
  "Pausa Cafetería, Santa Isabel 0122, Providencia":
    "ChIJ9RznfQDFYpYRElgu7h9mu68",
  "Puelo Coffee Roasters, Av. Vitacura 3535, Vitacura":
    "ChIJeSvJ2XrPYpYRWbCCHZzy9wU",
  "R3 Coffee & Roasters, Londres #42": "ChIJPRaPawDFYpYRxPoxB4kIYxM",
  "R3 Coffee & Roasters, Miraflores #537": "ChIJdyyrGDDFYpYRfWnh-sYdrwY",
  "R3 Coffee & Roasters, Merced #649": "ChIJXfApPQDFYpYRCHsGgltV2t0",
  "Santa Cafeína, Av. Providencia #2471": "ChIJz6hVIlrPYpYREQiSi9ISkVo",
  "Shibui, Bulevard Alameda 333, Santiago": "ChIJW1iBBn7FYpYRuY9bbQtF7Qw",
  "Somoszen, Bandera 620 Of. 311, Santiago Centro":
    "ChIJQRC_ngPFYpYRYS-DWPUJi9Q",
  "The Elephant Coffee, Napoleón 2868, 7550247 Las Condes":
    "ChIJM27HtnnPYpYRgmDdP_A8aPo",
  "Tolima Coffee, Irarrazaval 1989, local 1, Ñuñoa":
    "ChIJ7VGOdADPYpYRNy3TT_Qm_5c",
}

export function getGooglePlaceId(name: string, address: string) {
  return googlePlaceIds[`${name.normalize("NFC")}, ${address}`]
}
