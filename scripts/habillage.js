( self.MODULES ??= {} )[ 'habillage' ] = ( () => {
/**
 * Les faces d'un livre, dessinées d'après son modèle (modeles/*.json), quand l'application ne les donne pas.
 * dessinerFaces( modele, mesures, images, noms ) → { plat, dos, fond, page, papier } : des toiles, deux pixels par point (modele.finesse : plus, pour un livre montré en grand) ; images, celles du
 * modèle déjà lues (toile, embleme, gauche, droite) ; noms, les seules faces à refaire (toutes, sans rien dire) : le plat, par exemple, pendant qu'on écrit son titre. Les deux pages sont la même pièce : le plat cousu, la tranche, la feuille et l'ombre du pli.
 * Relié à droite, tout se retourne sauf ce qui se lit : le dos est alors la page de droite.
 */
let NET = 2;

const creer = ( [ l, h ], dessin ) => {
	const c = document.createElement( 'canvas' );
	c.width = l * NET;
	c.height = h * NET;
	const x = c.getContext( '2d' );
	x.scale( NET, NET );
	dessin( x, l, h );
	return c;
};
const couvrir = ( x, image, l, h ) => {                    // l'image remplit la place, sans se déformer
	const e = Math.max( l / image.width, h / image.height );
	x.drawImage( image, ( l - image.width * e ) / 2, ( h - image.height * e ) / 2, image.width * e, image.height * e );
};
const degrade = ( x, a, b, arrets ) => {                  // de gauche à droite
	const d = x.createLinearGradient( a, 0, b, 0 );
	arrets.forEach( ( [ o, teinte ] ) => d.addColorStop( o, teinte ) );
	return d;
};

const dessinerFaces = async ( modele, mesures, images, noms = [ 'plat', 'dos', 'fond', 'page', 'papier' ] ) => {
	await document.fonts.ready;
	const { couverture: c, papier: p, pages = {} } = modele;
	NET = modele.finesse || 2;
	const { page, chasse, angle } = mesures;
	const [ L, H ] = page;
	const droite = modele.reliure === 'droite';
	await Promise.all( [ c.police, p.police ].filter( Boolean ).map( ( nom ) => document.fonts.load( `20px "${ nom }"` ) ) );
	const titre = ( taille ) => `${ taille }px "${ c.police || 'Georgia' }", Georgia, serif`;

	// Le contour d'un plat ou d'une feuille : droit à la reliure (à gauche, ou à droite), arrondi de l'autre côté
	const contour = ( x, gauche, g, h, l, t, r ) => {
		x.beginPath();
		x.roundRect( g, h, l, t, gauche ? [ 0, r, r, 0 ] : [ r, 0, 0, r ] );
	};
	const coudre = ( x, gauche, retrait ) => {
		couvrir( x, images.toile, L, H );
		if ( c.couture ) {
			x.save();
			x.setLineDash( [ 4, 3.5 ] );
			x.lineCap = 'round';
			x.strokeStyle = c.couture;
			contour( x, gauche, gauche ? -retrait : retrait, retrait, L, H - 2 * retrait, angle - retrait );
			x.stroke();
			x.restore();
		}
	};
	const feuille = ( x, l, h ) => {
		x.fillStyle = p.fond;
		x.fillRect( 0, 0, l, h );
		x.fillStyle = x.strokeStyle = p.trait || 'transparent';
		x.globalAlpha = .35;
		if ( p.motif === 'points' ) {
			for ( let a = 12; a < l; a += 12 ) {
				for ( let b = 12; b < h; b += 12 ) {
					x.fillRect( a - .5, b - .5, 1, 1 );
				}
			}
		} else if ( p.motif === 'lignes' ) {
			x.lineWidth = .6;
			for ( let b = 42; b < h - 8; b += 16 ) {
				x.beginPath();
				x.moveTo( 0, b );
				x.lineTo( l, b );
				x.stroke();
			}
		} else if ( p.motif === 'cadre' ) {
			x.globalAlpha = .8;
			x.strokeRect( 12, 12, l - 24, h - 24 );
			x.lineWidth = .5;
			x.strokeRect( 15, 15, l - 30, h - 30 );
		}
		x.globalAlpha = 1;
	};
	const ecrire = ( x, contenu, image, gauche, l, h ) => {
		if ( image ) {
			couvrir( x, image, l, h );
		} else if ( contenu ) {
			x.fillStyle = c.encre;
			x.font = titre( 20 );
			x.fillText( contenu.titre || '', 24, 42 );
			x.fillStyle = p.encre || '#3d2b33';
			x.font = '13px system-ui, sans-serif';
			( contenu.texte || '' ).split( '\n' ).forEach( ( ligne, i ) => x.fillText( ligne, 24, 68 + i * 19 ) );
		}
		x.fillStyle = gauche ? degrade( x, 0, 34, [ [ 0, 'rgba(50, 35, 35, .22)' ], [ 1, 'rgba(50, 35, 35, 0)' ] ] ) : degrade( x, l - 34, l, [ [ 0, 'rgba(50, 35, 35, 0)' ], [ 1, 'rgba(50, 35, 35, .22)' ] ] );
		x.fillRect( 0, 0, l, h );
	};
	const cote = ( gauche, contenu, image ) => creer( page, ( x ) => {
		coudre( x, gauche, chasse / 2 );
		for ( let i = 0; i < 4; i++ ) {                        // trois feuilles de tranche, puis celle du dessus
			const l = L - chasse - 2 * i;
			x.save();
			x.translate( gauche ? 0 : L - l, chasse );
			contour( x, gauche, 0, 0, l, H - 2 * chasse, Math.max( 0, angle - chasse ) );
			x.shadowColor = 'rgba(0, 0, 0, .25)';
			x.shadowBlur = 2;
			x.fillStyle = p.tranche || '#e8dcd2';
			x.fill();
			x.restore();
			if ( i === 3 ) {
				x.save();
				x.translate( gauche ? 0 : L - l, chasse );
				contour( x, gauche, 0, 0, l, H - 2 * chasse, Math.max( 0, angle - chasse ) );
				x.clip();
				feuille( x, l, H - 2 * chasse );
				ecrire( x, contenu, image, gauche, l, H - 2 * chasse );
				x.restore();
			}
		}
	} );

	const couvrirPlat = () => creer( page, ( x ) => {
		x.save();
		if ( droite ) {                                         // la couture et le mors passent de l'autre côté
			x.translate( L, 0 );
			x.scale( -1, 1 );
		}
		coudre( x, true, chasse );
		x.fillStyle = degrade( x, 0, 24, [ [ 0, 'rgba(0, 0, 0, .28)' ], [ .5, 'rgba(255, 255, 255, .18)' ], [ .65, 'rgba(0, 0, 0, .16)' ], [ 1, 'rgba(0, 0, 0, 0)' ] ] );
		x.fillRect( 0, 0, 24, H );                              // le mors de la reliure
		x.restore();
		x.textAlign = 'center';
		x.textBaseline = 'middle';
		const voulue = c.taille || 28;                          // un titre long se réduit jusqu'à tenir
		x.font = titre( voulue );
		const taille = voulue * Math.min( 1, ( L - 2 * 48 ) / x.measureText( c.titre || '' ).width );
		x.font = titre( taille );
		const large = x.measureText( c.titre || '' ).width + 2 * 34;
		if ( c.etiquette ) {
			const haut = taille * 1.6 + 24;
			x.save();
			x.shadowColor = 'rgba(0, 0, 0, .25)';
			x.shadowBlur = 4;
			x.shadowOffsetY = 2;
			x.fillStyle = c.etiquette;
			x.beginPath();
			x.roundRect( ( L - large ) / 2, ( H - haut ) / 2, large, haut, 4 );
			x.fill();
			x.restore();
			x.globalAlpha = .35;
			x.strokeStyle = c.encre;
			x.strokeRect( ( L - large ) / 2 + 6, ( H - haut ) / 2 + 6, large - 12, haut - 12 );
			x.globalAlpha = 1;
		}
		if ( images.embleme ) {                                 // au milieu, le titre dessous
			const t = Math.min( L, H ) * ( c.grandeur || .5 );
			const e = t / Math.max( images.embleme.width, images.embleme.height );
			x.drawImage( images.embleme, ( L - images.embleme.width * e ) / 2, ( H - images.embleme.height * e ) / 2 - ( c.titre ? taille / 2 : 0 ), images.embleme.width * e, images.embleme.height * e );
		}
		x.fillStyle = c.encre;
		x.fillText( c.titre || '', L / 2, images.embleme ? H - 34 : H / 2 );
		if ( c.elastique ) {
			x.shadowColor = 'rgba(0, 0, 0, .3)';
			x.shadowBlur = 4;
			x.fillStyle = c.elastique;
			x.fillRect( droite ? 34 : L - 46, -4, 12, H + 8 );
		}
	} );

	const faces = {
		plat: couvrirPlat,
		dos: () => ( droite ? cote( true, pages.droite, images.droite ) : cote( false, pages.gauche, images.gauche ) ),
		fond: () => cote( ! droite ),
		page: () => creer( [ L - chasse, H - 2 * chasse ], ( x, l, h ) => {
			feuille( x, l, h );
			const cle = droite ? 'gauche' : 'droite';
			ecrire( x, pages[ cle ], images[ cle ], ! droite, l, h );
		} ),
		papier: () => creer( page, feuille ),
	};
	return Object.fromEntries( noms.map( ( nom ) => [ nom, faces[ nom ]() ] ) );
};

return { dessinerFaces };
} )();
