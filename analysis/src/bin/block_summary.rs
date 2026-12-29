use ciao_analysis::km;
use serde::{Deserialize, Serialize};
use std::{collections::BTreeMap, env, fs};

const CUTOFFS: [f64; 3] = [0.6, 1.2, 2.0];

#[derive(Deserialize)]
struct Input { libraries: Vec<Library>, blocks: Vec<Block> }
#[derive(Deserialize)]
struct Library { city: String, point: [f64; 2] }
#[derive(Deserialize)]
struct Block { city: String, tract_id: String, point: [f64; 2], population: u64 }

#[derive(Default, Serialize)]
struct CityTotals {
    total_population: u64,
    qualifying_population: [u64; 3],
    histogram_0_5km: Vec<u64>,
    populated_blocks: u64,
}

#[derive(Default, Serialize)]
struct TractTotals { population: u64, farther_population: [u64; 3] }

#[derive(Serialize)]
struct GridTotals { city: String, point: [f64; 2], population: u64, farther_population: [u64; 3] }

#[derive(Serialize)]
struct Output {
    cities: BTreeMap<String, CityTotals>,
    tracts: BTreeMap<String, TractTotals>,
    grid: Vec<GridTotals>,
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let args: Vec<String> = env::args().collect();
    let input: Input = serde_json::from_str(&fs::read_to_string(&args[1])?)?;
    let mut output = Output { cities: BTreeMap::new(), tracts: BTreeMap::new(), grid: Vec::new() };
    let mut grid: BTreeMap<(String, i32, i32), GridTotals> = BTreeMap::new();
    for block in input.blocks {
        let distance = input.libraries.iter()
            .filter(|library| library.city == block.city)
            .map(|library| km(block.point, library.point))
            .min_by(f64::total_cmp).expect("each city needs libraries");
        let city = output.cities.entry(block.city.clone()).or_default();
        city.total_population += block.population;
        city.populated_blocks += 1;
        let bin = (distance / 0.5).floor() as usize;
        if city.histogram_0_5km.len() <= bin { city.histogram_0_5km.resize(bin + 1, 0); }
        city.histogram_0_5km[bin] += block.population;
        let tract = output.tracts.entry(block.tract_id).or_default();
        tract.population += block.population;
        let x = (block.point[0] * 100.0).floor() as i32;
        let y = (block.point[1] * 100.0).floor() as i32;
        let cell = grid.entry((block.city.clone(), x, y)).or_insert_with(|| GridTotals {
            city: block.city.clone(), point: [(f64::from(x) + 0.5) / 100.0, (f64::from(y) + 0.5) / 100.0],
            population: 0, farther_population: [0; 3],
        });
        cell.population += block.population;
        for (index, cutoff) in CUTOFFS.iter().enumerate() {
            if distance <= *cutoff { city.qualifying_population[index] += block.population; }
            else {
                tract.farther_population[index] += block.population;
                cell.farther_population[index] += block.population;
            }
        }
    }
    output.grid = grid.into_values().collect();
    for (city_name, city) in &output.cities {
        let prefix = if city_name == "Chicago" { "17" } else { "36" };
        assert_eq!(city.histogram_0_5km.iter().sum::<u64>(), city.total_population);
        let tracts: Vec<_> = output.tracts.iter().filter(|(id, _)| id.starts_with(prefix)).collect();
        assert_eq!(tracts.iter().map(|(_, tract)| tract.population).sum::<u64>(), city.total_population);
        for (index, qualifying) in city.qualifying_population.iter().enumerate() {
            let farther: u64 = tracts.iter().map(|(_, tract)| tract.farther_population[index]).sum();
            assert_eq!(*qualifying + farther, city.total_population);
            let grid_farther: u64 = output.grid.iter().filter(|cell| &cell.city == city_name)
                .map(|cell| cell.farther_population[index]).sum();
            assert_eq!(farther, grid_farther);
        }
    }
    fs::write(&args[2], serde_json::to_string(&output)?)?;
    Ok(())
}
