const fetch = (...args)=>import('node-fetch').then(({default:f})=>f(...args));
module.exports = async function tmdb(path){
 const key = process.env.TMDB_API_KEY;
 const url = `https://api.themoviedb.org/3${path}?api_key=${key}`;
 const r = await fetch(url);
 return r.json();
};