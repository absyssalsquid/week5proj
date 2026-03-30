import { useEffect, useState } from 'react'
import axios from 'axios';
import parse from 'html-react-parser';
import './App.css'

// const API_URL = 'https://api.artic.edu/api/v1/artworks/search';
// const response = await axios.get(`${API_URL}?q=arms+and+armor&fields=null`);
// const total_pages = response.data.pagination.total_pages;

// https://api.artic.edu/docs/#collections
const API_URL = 'https://api.artic.edu/api/v1/artworks/search?q=arms+and+armor';
const total_pages = 80;

function App() {
	const [artworkData, setArtworkData] = useState({
		'title': 'default',
		'url': null,
		'artist_display': 'default',
		'date_display': 'default',
		'term_titles': [],
	});
	const [exclusionFilters, setExclusionFilters] = useState(new Set());
	const [seenImages, setseenImages] = useState([]);

	async function getRandomArtwork() {
		// select a random page
		const page_num = Math.floor(Math.random() * total_pages) + 1;
		const page_response = await axios.get(`${API_URL}&page=${page_num}&fields=api_link`);
		const artworks = page_response.data.data;
		
		// select a random entry on page
		const idx = Math.floor(Math.random() * artworks.length);
		const artwork_api_link = artworks[idx].api_link;
		
		console.log(page_num, idx);
		console.log(artwork_api_link);
		return artwork_api_link;
	}

	async function getImgWidth(img_api_url) {
		const img_api_response = await axios.get(img_api_url+'/info.json');
		const img_sizes = img_api_response.data.sizes;
		var idx = 0;
		var [w, h] = [0,0];

		while(w < 843 && h < 843){
			w = img_sizes[idx].width;
			h = img_sizes[idx].height;
			idx ++;
		}
		if (w > 843) return 843;
		return w;
	}
	
	async function validateArtwork(artwork_api_link) {
		const art_response = await axios.get(artwork_api_link);
		const art_data = art_response.data.data;

		// get url of image
		if (art_data.image_id == null) return false;
		const iiif_url = art_response.data.config.iiif_url;
		const img_api_url = iiif_url + '/' + art_data.image_id
		// console.log(img_api_url);

		const img_w = await getImgWidth(img_api_url);
		const img_url = img_api_url + `/full/${img_w},/0/default.jpg`;
		console.log(img_url);

		// check if meets filters
		const commonEls = exclusionFilters.intersection(new Set(art_data.term_titles));
		if (commonEls.size > 0) return false;
		
		// get properties interested in
		console.log(art_data.title);
		const newArtworkData = {
			'title': art_data.title,
			'url': img_url,
			'artist_display': art_data.artist_display,
			'date_display': art_data.date_display,
			'term_titles': art_data.term_titles,
			'description': art_data.description,
		}
		displayArtwork(newArtworkData);
		return true;
	}
	
	const displayArtwork = (newArtworkData, old=false) => {
		setArtworkData(newArtworkData);
		if (!old){
			setseenImages((prevState) => {
				return [...prevState, newArtworkData]
			})
		}
	}

	async function getValidArtwork() {
		var art_data = await getRandomArtwork();
		while (! (await validateArtwork(art_data))){
			art_data = await getRandomArtwork();
		}
	}

	const exclude = (tag) => {
		if (tag == 'arms and armor') return;
		console.log('exclude: ', tag);
		setExclusionFilters((prevState)=>(new Set([...prevState, tag])));
	}

	const unexclude = (tag) => {
		console.log('unexclude: ', tag);
		setExclusionFilters((prevState)=>{
			var ns = new Set([...prevState]);
			ns.delete(tag);
			return ns
		});
	}

	useEffect(() => {
		getValidArtwork();
	},[])

	return (
		<>
			<div className='main-container'>
				<div className='artwork-container'>
					<img src={artworkData.url}></img>
				</div>

				<div className='text-panel'>
					<div>
							<h1 className='title'>{artworkData.title}</h1>
							<p>{artworkData.date_display ? artworkData.date_display : "unknown date"}</p>
							<p>{artworkData.artist_display ? artworkData.artist_display : "unknown creator"}</p>
							<div className='description'>
								{artworkData.description && parse(artworkData.description)}
							</div>
							<div className='tag-container'>
									{artworkData.term_titles.map((value) => (
											<div className='tag' onClick={() => exclude(value)}>
													{value}
											</div>
									))}
							</div>
					</div>

					<div className='nav'>
							<h2 className='subtitle'>Exclude</h2>
							<div className='tag-container'>
									{exclusionFilters.size == 0 ? "Select a tag to exclude it" : [...exclusionFilters].map((value) => (
											<div className='tag excluded' onClick={() => unexclude(value)}>
													{value}
											</div>
									))}
							</div>
							<button className='random' onClick={getValidArtwork}>
								Open armory
							</button>
					</div>

				</div>
			</div>

			<div className='gallery'>
				{seenImages.toReversed().map((value) => {
					return (
						<div className='seen-img-card' onClick={() => displayArtwork(value, true)}>
							<img src={value.url}/>
						</div>
					)
				}
				)}
			</div>

		</>
	)
}

export default App;
