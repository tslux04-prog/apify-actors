# Korea Public Auction Cars & Vehicles (Onbid / KAMCO)

Cars, trucks, vans, buses, motorcycles, fire and special vehicles, and forklifts offered at official South Korean government and public-agency auctions on **Onbid**, run by KAMCO (Korea Asset Management Corporation). Data comes from the official open API on data.go.kr, not scraping.

## What you get

One row per vehicle: maker, model, model year, mileage (km), fuel, transmission, engine size, vehicle class, color, plate number, location, appraisal value, current minimum bid, failed rounds, bid start and end, selling agency and a thumbnail URL. Fuel and transmission are also given in English.

## Use cases

- Used car exporters sourcing low-mileage ex-government vehicles from Korea
- Dealers watching fire trucks, buses and special vehicles from public agencies
- AI agents answering "which Hyundai trucks are up for government auction in Korea this week, and at what minimum bid?"

## Input

Keyword (Korean region, maker or model, e.g. 현대, 포터, 서울), asset categories, private-sale-only switch, upcoming-only filter (default on), max results.

## Pricing

Pay per result.

## Source

한국자산관리공사_차세대 온비드 차량 물건목록 조회서비스, data.go.kr (free public data, no usage restrictions).
