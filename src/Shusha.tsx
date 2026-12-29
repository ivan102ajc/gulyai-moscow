import { useState, useRef } from "react";

export function Cat({ color, pet }: { color: string; pet: () => void }) {
  const [happy, h] = useState(false),
    timer = useRef(0);
  return (
    <button
      className="shusha"
      aria-label="Погладить Шушу"
      onClick={() => {
        h(true);
        pet();
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => h(false), 1800);
      }}
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty(
          "--look",
          ((e.clientX - box.left) / box.width - 0.5) * 12 + "px",
        );
      }}
      onPointerLeave={(e) => e.currentTarget.style.setProperty("--look", "0px")}
    >
      <svg viewBox="0 0 460 390" aria-hidden="true">
        <defs>
          <radialGradient id="coat" cx="33%" cy="8%" r="85%">
            <stop stopColor="#535061" />
            <stop offset=".48" stopColor="#282633" />
            <stop offset="1" stopColor="#11101a" />
          </radialGradient>
          <linearGradient id="iris" x2="0" y2="1">
            <stop stopColor="#ec8830" />
            <stop offset=".8" stopColor="#ffde74" />
          </linearGradient>
          <filter id="fur" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency=".22"
              numOctaves="3"
              result="hair"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="hair"
              scale="8"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
        <ellipse
          cx="229"
          cy="360"
          rx="164"
          ry="16"
          fill="#372738"
          opacity=".28"
        />
        <path
          className="tail"
          d="M289 330Q419 368 412 266T375 218"
          stroke="#1c1926"
          strokeWidth="43"
          strokeLinecap="round"
          fill="none"
        />
        <g filter="url(#fur)" fill="url(#coat)">
          <path d="M105 334Q85 278 144 218L282 200Q344 258 327 347Q249 379 105 334" />
          <ellipse cx="101" cy="295" rx="40" ry="55" fill="#966035" />
        </g>
        <path
          d="M100 260Q144 276 145 329"
          fill="none"
          stroke="#e7ae60"
          strokeWidth="13"
        />
        <path
          d="M139 203Q107 271 154 283L122 320 158 340 193 281Q318 283 304 217Z"
          fill={color}
        />
        <path
          d="M147 258Q225 290 294 248M137 305l31 17"
          stroke="#702321"
          opacity=".32"
          fill="none"
          strokeWidth="6"
        />
        <g className="cathead">
          <g filter="url(#fur)" fill="url(#coat)">
            <path d="M97 125Q78 40 95 18Q118 15 177 64L244 63Q300 17 328 20Q341 42 326 130Q388 230 250 251Q46 277 76 161Z" />
            <path d="M148 87L191 42 187 61 223 37 215 58 253 49 258 80M92 150L59 144 76 165 51 171 78 191 60 196 105 220M319 149L359 136 346 161 370 177 341 183 362 199 315 216" />
          </g>
          <path
            d="M102 39Q106 33 151 75L112 97ZM312 39Q316 40 308 95L269 75Z"
            fill="#b57579"
          />
          <path
            d="M107 67l12 18 2-12 9 10M301 68l-11 20-3-10-9 5"
            fill="none"
            stroke="#f9b9a0"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {[150, 269].map((x, i) => (
            <g key={x} transform={"translate(" + x + " 151)"}>
              {happy ? (
                <path
                  d="M-30 4Q0 -30 29 4"
                  fill="none"
                  stroke="#ffcf62"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
              ) : (
                <g className="blink">
                  <ellipse rx="44" ry="47" fill="#0e0c13" />
                  <ellipse rx="40" ry="42" fill="url(#iris)" />
                  <g className="pupils">
                    <ellipse
                      cx={i ? -5 : 5}
                      cy="-4"
                      rx="27"
                      ry="35"
                      fill="#100e17"
                    />
                    <circle cx="-9" cy="-21" r="10" fill="white" />
                    <circle cx="12" cy="8" r="4" fill="#fff7ed" />
                  </g>
                </g>
              )}
              <ellipse cy="48" rx="18" ry="6" fill="#fb9286" opacity=".4" />
            </g>
          ))}
          <path d="M199 185Q209 180 220 185Q210 203 199 185" fill="#ff9b94" />
          <g stroke="#e4c9ba" fill="none" strokeLinecap="round">
            <path
              d="M210 194Q202 206 194 198M210 194Q217 206 226 198"
              strokeWidth="3"
            />
            <path
              d="M118 186L35 168M117 195L23 201M123 203L52 225M304 188L388 168M306 195L396 201M300 202L370 225"
              strokeWidth="2"
            />
          </g>
        </g>
        <g fill="url(#coat)" filter="url(#fur)">
          <ellipse cx="169" cy="343" rx="43" ry="26" />
          <ellipse cx="268" cy="343" rx="43" ry="26" />
        </g>
        <path
          d="M157 354l3-9m14 11 2-9m81 8 1-10m16 10 1-8"
          stroke="#706b7a"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {happy && (
          <path
            fill="#ff623f"
            d="M377 60C340 30 380 10 384 36C406 15 422 53 377 60"
          />
        )}
      </svg>
    </button>
  );
}
export function Skyline() {
  return (
    <svg
      className="skyline"
      viewBox="0 0 700 400"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
    >
      <circle cx="482" cy="149" r="129" fill="var(--sun)" />
      <g fill="#fff6d2">
        <path d="M76 141h191q-8-27-49-22-21-66-72-9-56-9-70 31M498 94h198q-13-24-54-18-36-46-77-4-42-5-67 22" />
      </g>
      <g fill="#c58375">
        <path d="M0 400V311H94V243H185V290H202V204L229 148 254 204V291H306V226H452V274H575V208H700V400Z" />
        <path
          d="M203 203Q175 169 229 138Q285 168 254 203M228 148V103"
          stroke="#bf695a"
          strokeWidth="4"
        />
      </g>
      <path fill="#ae5449" d="M543 360V187H559L594 52 628 187H641V360Z" />
      <path
        d="M592 31l6 13 14 1-11 9 3 14-12-8-13 8 4-14-12-9 15-1"
        fill="#eb5332"
      />
      <circle
        cx="592"
        cy="225"
        r="30"
        fill="#353343"
        stroke="#ffd484"
        strokeWidth="6"
      />
      <path d="M592 204v21l12 6" stroke="white" strokeWidth="4" fill="none" />
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i} transform={`translate(${i * 75} ${280 + (i % 3) * 20})`}>
          <path
            d="M0 130V0h76V130"
            fill={["#9c605a", "#685469", "#52445a"][i % 3]}
          />
          <path d="M-3 0L37 -30 80 0" fill="#383447" />
          <path d="M14 13h12v18H14zm31 0h12v18H45z" fill="#ffcf78" />
        </g>
      ))}
      <path d="M0 368L700 342V400H0" fill="#9d5949" />
      <path d="M0 362L700 336" stroke="#ffd292" strokeWidth="14" />
    </svg>
  );
}
