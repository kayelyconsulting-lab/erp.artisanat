import React from 'react';
import {Composition} from 'remotion';
import {Pub} from './Pub';
import {Tuto} from './Tuto';
import TL from './tuto-timeline.json';
export const Root: React.FC = () => (
  <>
    <Composition id="PubH" component={Pub} durationInFrames={960} fps={30} width={1920} height={1080} />
    <Composition id="PubV" component={Pub} durationInFrames={960} fps={30} width={1080} height={1920} />
    <Composition id="Pub45" component={Pub} durationInFrames={960} fps={30} width={1080} height={1350} />
    <Composition id="Tuto" component={Tuto} durationInFrames={TL.total} fps={30} width={1920} height={1080} />
  </>
);
