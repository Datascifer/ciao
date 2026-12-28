use serde::{Deserialize, Serialize};
use std::{env, fs};
use ciao_analysis::km;

#[derive(Deserialize)]
struct Input {
    tracts: Vec<Tract>,
    libraries: Vec<Library>,
}

#[derive(Deserialize)]
struct Tract {
    id: String,
    name: String,
    city: String,
    point: [f64; 2],
    population: u64,
}

#[derive(Deserialize)]
struct Library {
    name: String,
    city: String,
    point: [f64; 2],
}

#[derive(Serialize)]
struct ResultRow {
    id: String,
    name: String,
    city: String,
    point: [f64; 2],
    population: u64,
    nearest_km: f64,
    nearest_library: String,
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let args: Vec<String> = env::args().collect();
    let input: Input = serde_json::from_str(&fs::read_to_string(&args[1])?)?;
    let rows: Vec<ResultRow> = input.tracts.into_iter().map(|tract| {
        let (distance, library) = input.libraries.iter()
            .filter(|library| library.city == tract.city)
            .map(|library| (km(tract.point, library.point), library))
            .min_by(|a, b| a.0.total_cmp(&b.0)).expect("each city needs libraries");
        ResultRow {
            id: tract.id, name: tract.name, city: tract.city, point: tract.point,
            population: tract.population,
            nearest_km: distance,
            nearest_library: library.name.clone(),
        }
    }).collect();
    fs::write(&args[2], serde_json::to_string(&rows)?)?;
    Ok(())
}
