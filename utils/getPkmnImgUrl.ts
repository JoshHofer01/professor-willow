/**
 * PokeAPI's HOME render for a Pokémon: 512 px 3D artwork that fills its
 * frame, close to how Pokémon look in GO (the classic 96 px sprites are
 * small pixel art with wide margins).
 */
export function getPkmnImgUrl(dexNr: number, isShiny?: boolean) {
  const base = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home";
  return isShiny ? `${base}/shiny/${dexNr}.png` : `${base}/${dexNr}.png`;
}
