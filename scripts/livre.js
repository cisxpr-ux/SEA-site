( self.MODULES ??= {} )[ 'livre' ] = ( () => {
/**
 * Le livre en 3D : sa couverture, son dos, son bloc de feuilles (creusé près de la reliure), quelques feuilles qui se soulèvent quand il s'ouvre,
 * et son marque-page. Ouvert, la couverture est couchée à gauche : son dos porte la page de gauche ; le bloc, celle de droite ; le
 * marque-page, collé au bord haut de la couverture, se couche dans le pli, d'une page à l'autre, et dépasse en bas.
 *
 * Son repère : x vers la droite, y vers le haut, z vers nous ; la reliure sur l'axe z. La hauteur d'un plat vaut 1, sa largeur `rapport`.
 * creerLivre( { rapport, chasse, angle, epais, ruban, plat, dos, fond, page, toile, papier, marque } ) → { groupe, plan, planPlat, poser( o, aplati ) } :
 * epais, l'épaisseur des feuilles ; ruban, { largeur, depasse } du marque-page (rien : sans) ; puis les textures des faces (fond, le
 * dedans du plat de derrière ; marque, le marque-page) ; angle, l'arrondi de la couverture (celui des pages suit, en retrait de la chasse) ;
 * poser, l'ouverture de 0 à 1, et l'épaisseur rentrée de 0 à 1 (à plat, il se confond avec un livre dessiné) ; plan, la hauteur de la page ; planPlat, celle qu'elle aura à plat.
 */
const { plaque, colonnes, rentre } = MODULES[ 'pieces' ];

const PLAT = .018;                                         // l'épaisseur d'un plat
const RENTRE = .98;                                        // ce que le bloc perd de son épaisseur, à plat : les deux pages sont alors à la même hauteur
const FEUILLES = 4;                                        // celles qui se soulèvent
const COLONNES = 40;
const RANGS = 48;                                          // le marque-page, sur sa longueur
const LISIERES = 8;                                        // et sur sa largeur

const borner = ( v ) => Math.min( 1, Math.max( 0, v ) );
const entre = ( a, b, t ) => a + ( b - a ) * t;

const creerTranche = () => {                               // les feuilles vues de côté
	const c = document.createElement( 'canvas' );
	c.width = 4;
	c.height = 64;
	const x = c.getContext( '2d' );
	for ( let i = 0; i < 64; i += 2 ) {
		x.fillStyle = i % 4 ? '#f6ebe6' : '#dccbc6';
		x.fillRect( 0, i, 4, 2 );
	}
	const t = new THREE.CanvasTexture( c );
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
};

const creerLivre = ( { rapport, chasse, angle, epais = .075, ruban, plat, dos, fond, page, toile, papier, marque } ) => {
	const groupe = new THREE.Group();
	const matiere = ( options ) => new THREE.MeshStandardMaterial( options );
	const mate = ( options ) => new THREE.MeshLambertMaterial( options );   // le papier : sans reflet
	const mToile = matiere( { map: toile, roughness: .82 } );
	const mPlat = matiere( { map: plat, roughness: .72 } );
	const mDos = mate( { map: dos } );
	const mFond = mate( { map: fond } );
	const mPage = mate( { map: page } );
	const mFeuille = mate( { map: papier, side: THREE.DoubleSide } );
	dos.center.set( .5, .5 );                                // la face de dessous se lit à l'endroit une fois la couverture retournée
	dos.rotation = Math.PI;

	const boite = plaque( rapport, PLAT, 1, angle );
	const dessous = new THREE.Mesh( boite, [ mToile, mFond, mToile ] );
	dessous.position.set( rapport / 2, PLAT / 2, 0 );
	const pivot = new THREE.Group();
	const dessus = new THREE.Mesh( boite, [ mToile, mPlat, mDos ] );
	dessus.position.set( rapport / 2, PLAT / 2, 0 );
	pivot.add( dessus );
	const reliure = new THREE.Mesh( new THREE.BoxGeometry( PLAT, 1, 1 ), mToile );

	// Le bloc : la page du dessus, qui descend vers la reliure, et sa tranche
	const large = rapport - chasse;
	const haute = 1 - 2 * chasse;
	const arrondi = Math.max( .004, angle - chasse );
	const places = colonnes( large, arrondi, COLONNES );
	const bords = places.map( ( d ) => haute / 2 - rentre( d, large, arrondi ) );
	const n = COLONNES + 1;
	const creerFeuille = ( mesh ) => {                       // deux rangs de points, du haut au bas de la page, coupés aux mêmes places
		const uv = mesh.geometry.attributes.uv;
		for ( let i = 0; i < n; i++ ) {
			const u = places[ i ] / large;
			uv.setXY( i, u, .5 + bords[ i ] / haute );
			uv.setXY( n + i, u, .5 - bords[ i ] / haute );
		}
		mesh.frustumCulled = false;
		return mesh;
	};
	const nappe = () => new THREE.PlaneGeometry( large, haute, COLONNES, 1 ).rotateX( -Math.PI / 2 );
	const dessusBloc = creerFeuille( new THREE.Mesh( nappe(), mPage ) );

	// La tranche suit le tour de la page : le haut, le bord, le bas
	const tour = [ ...places.map( ( d, i ) => [ d, -bords[ i ] ] ), ...places.map( ( d, i ) => [ d, bords[ i ] ] ).reverse() ];
	const bloc = new THREE.Mesh( new THREE.PlaneGeometry( 1, 1, tour.length - 1, 1 ), matiere( { map: creerTranche(), roughness: .95, side: THREE.DoubleSide } ) );
	bloc.frustumCulled = false;
	const creux = ( s ) => .34 * Math.exp( -s / .05 );       // la part d'épaisseur perdue à la distance s de la reliure
	const poserBloc = ( e, o ) => {
		const hauteur = ( d ) => PLAT + e * ( 1 - creux( d ) * o );
		const p = dessusBloc.geometry.attributes.position;
		places.forEach( ( d, i ) => {
			p.setXYZ( i, d, hauteur( d ) + .0012, -bords[ i ] );
			p.setXYZ( n + i, d, hauteur( d ) + .0012, bords[ i ] );
		} );
		const b = bloc.geometry.attributes.position;
		tour.forEach( ( [ d, z ], i ) => {
			b.setXYZ( i, d, hauteur( d ), z );
			b.setXYZ( tour.length + i, d, PLAT, z );
		} );
		p.needsUpdate = b.needsUpdate = true;
		dessusBloc.geometry.computeVertexNormals();
		bloc.geometry.computeVertexNormals();
	};

	// Les feuilles : chacune tourne autour de la reliure, et sa pointe traîne derrière
	const feuilles = Array.from( { length: FEUILLES }, () => creerFeuille( new THREE.Mesh( nappe(), mFeuille ) ) );
	const plier = ( mesh, angle, courbe, pied ) => {
		const p = mesh.geometry.attributes.position;
		let [ px, py ] = [ 0, pied ];
		places.forEach( ( d, i ) => {
			p.setXYZ( i, px, py, -bords[ i ] * .997 );
			p.setXYZ( n + i, px, py, bords[ i ] * .997 );
			const pas = ( ( places[ i + 1 ] ?? d ) - d ) * .997;
			const a = angle - courbe * ( d / large ) ** 1.6;
			px += pas * Math.cos( a );
			py += pas * Math.sin( a );
		} );
		p.needsUpdate = true;
		mesh.geometry.computeVertexNormals();
	};

	// Le marque-page : fermé, il sort d'entre les pages ; ouvert, il se couche dans le pli, à cheval sur les deux ;
	// collé tout en haut, plié sur le bord de la couverture, il retombe au bout ; ses bords et sa pointe sont dans son image
	const languette = ruban && new THREE.Mesh( new THREE.PlaneGeometry( 1, 1, LISIERES, RANGS ), matiere( { map: marque, alphaTest: .1, alphaToCoverage: true, roughness: .6, side: THREE.DoubleSide } ) );
	const poserRuban = ( e, o ) => {
		const centre = ruban.largeur / 2 * ( 1 - borner( ( o - .55 ) / .45 ) );
		const bord = PLAT + e * ( 1 - creux( 0 ) * o );
		const p = languette.geometry.attributes.position;
		for ( let r = 0; r <= RANGS; r++ ) {
			for ( let l = 0; l <= LISIERES; l++ ) {
				const u = l / LISIERES * 2 - 1;
				const x = centre + u * ruban.largeur / 2;
				const z = entre( -.5, .5 + ruban.depasse, r / RANGS ) - ( r ? 0 : .003 );
				const page = x >= 0 ? PLAT + e * ( 1 - creux( x ) * o ) : entre( bord, PLAT, borner( -x / ( ruban.largeur / 2 ) ) );
				const tombe = borner( ( z - haute / 2 ) / ( chasse + .05 ) );
				const pose = entre( PLAT, page, borner( ( z + .5 ) / chasse ) );   // de la toile aux feuilles
				p.setXYZ( r * ( LISIERES + 1 ) + l, x, r ? entre( pose, .004, tombe * tombe * ( 3 - 2 * tombe ) ) + .003 : 0, z );
			}
		}
		p.needsUpdate = true;
		languette.geometry.computeVertexNormals();
	};

	groupe.add( dessous, pivot, reliure, bloc, dessusBloc, ...feuilles, ...( languette ? [ languette ] : [] ) );
	groupe.traverse( ( m ) => {
		m.castShadow = m.receiveShadow = true;
	} );

	if ( languette ) {
		languette.frustumCulled = false;
	}

	const livre = {
		groupe,
		plan: PLAT + epais,
		planPlat: PLAT + epais * ( 1 - RENTRE ),
		poser: ( o, aplati = 0 ) => {
			const ouvert = borner( o );
			const e = epais * ( 1 - RENTRE * aplati );
			livre.plan = PLAT + e;
			pivot.position.y = entre( PLAT + epais, 0, ouvert ) + PLAT * Math.sin( Math.PI * ouvert / 2 );
			pivot.rotation.z = Math.PI * o;                        // o passe à peine 1 puis y revient : elle rebondit en se posant
			reliure.scale.y = entre( epais + 2 * PLAT, .03, ouvert );
			reliure.rotation.z = entre( 0, Math.PI / 2, ouvert );
			reliure.position.set( entre( -PLAT / 2, 0, ouvert ), entre( ( epais + 2 * PLAT ) / 2, PLAT / 2, ouvert ), 0 );
			poserBloc( e, ouvert );
			languette && poserRuban( e, ouvert );
			feuilles.forEach( ( f, k ) => {                         // elles partent avec la couverture, puis retombent l'une après l'autre
				const t = borner( ( ouvert - .12 * k ) / ( 1 - .12 * k ) );
				const leve = Math.sin( Math.PI * t ) ** 1.3 * ( 1.25 - .24 * k );
				f.visible = leve > .01;
				plier( f, leve, leve * .75, PLAT + e * ( 1 - creux( 0 ) * ouvert ) + .002 );
			} );
		},
	};
	return livre;
};

return { creerLivre };
} )();
