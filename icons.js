import {createView} from './view'
import {flowers,greens,pots,decor} from './garden'
let app=createView(document.createElement('canvas'),true)
window.makeIcons=()=>Object.fromEntries(Object.keys({...flowers,...greens,...pots,...decor}).map(k=>[k,app.thumbImage(k)]))
