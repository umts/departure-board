import { useContext } from "react";
import DepartureTimeFormatterContext from "../contexts/DepartureTimeFormatterContext.js";
import useRouteColors from "../hooks/useRouteColors.js";
import classNames from "./Departure.module.scss";

export default function Departure({ route, destination, time, color, cancelled }) {
  const timeFormatter = useContext(DepartureTimeFormatterContext);
  const colorings = useRouteColors(color);
  return (
    <li className={classNames["departure-container"]}>
      <div className={classNames["departure-route"]} style={colorings}>
        {route}
      </div>
      <div className={classNames["departure-destination"]} style={colorings}>
        {destination}
      </div>
      <div className={classNames["departure-time"]} style={colorings}>
        {cancelled ? <s>{timeFormatter(time)}</s> : timeFormatter(time)}
      </div>
    </li>
  );
}
