/** Elección de modo claro u oscuro de la tienda, guardada en el celular. */
export const THEME_KEY = "bm-tema";

/** Va en el `<head>` para pintar el modo correcto antes del primer cuadro. */
export const THEME_SCRIPT = `(function(){var t=null;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t})()`;
