import {PawPrint,Trees,Palette,Coffee,Check} from 'lucide-react';
import {byId} from './data';
export const quests=[
 {name:'Первый след',types:[],goal:1,icon:PawPrint,tip:'Отметьте первую остановку кнопкой «Я на месте».'},
 {name:'Зелёные острова',types:['Парк','Сад'],goal:5,icon:Trees,tip:'Откройте пять парков или садов.'},
 {name:'Город искусства',types:['Музей','Галерея','Выставка'],goal:3,icon:Palette,tip:'Загляните в три музея, галереи или выставочных зала.'},
 {name:'Время на кофе',types:['Кафе','Пекарня','Кондитерская'],goal:4,icon:Coffee,tip:'Попробуйте четыре кафе, пекарни или кондитерские.'},
];
export function Quests({visited,browse}:{visited:Set<number>,browse:(name:string)=>void}){
 return <><h2>Коллекции Шуши</h2><p>Засчитываются разные места из дневника на этом устройстве. Повторные визиты не считаются.</p><div className="quests">{quests.map(({name,types,goal,tip,icon:Icon})=>{
 const matches=[...visited].map(id=>byId[id]).filter(p=>!types.length||types.includes(p.type));const value=Math.min(matches.length,goal);const done=value===goal;
 return <section key={name} className={done?'earned':''}><div className="row"><Icon/><b>{name}</b></div><p>{tip}</p><progress aria-label={name} value={value} max={goal}/><div className="row">{done&&<Check/>}{done?'Собрано · ':''}{value} из {goal}</div>{!!matches.length&&<details><summary>Где я был</summary>{matches.map(p=><p key={p.id}>{p.name}</p>)}</details>}<button onClick={()=>browse(name)}>Найти новые места</button></section>
 })}</div></>
}
