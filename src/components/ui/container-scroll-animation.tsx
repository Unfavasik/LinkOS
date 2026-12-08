import React, { useEffect, useRef, useState } from 'react';
import {
  useScroll,
  useSpring,
  useTransform,
  motion,
  type MotionValue,
} from 'motion/react';

export interface ContainerScrollProps {
  titleComponent?: string | React.ReactNode;
  children: React.ReactNode;
  /** Compact mode fits inline inside hero or split columns without tall spacer padding. */
  compact?: boolean;
  /** "tablet" renders the classic bezel card; "frame" applies the 3D scroll tilt directly around custom device frames. */
  variant?: 'tablet' | 'frame';
  className?: string;
}

export const ContainerScroll: React.FC<ContainerScrollProps> = ({
  titleComponent,
  children,
  compact = false,
  variant = 'tablet',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 1024);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: compact
      ? isMobile
        ? ['start 90%', 'center center']
        : ['start 120px', 'end start']
      : ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  const scaleDimensions = (): [number, number] => {
    if (compact) {
      return isMobile ? [0.9, 1] : [1.04, 0.98];
    }
    return isMobile ? [0.7, 0.9] : [1.05, 1];
  };

  const rotate = useTransform(smoothProgress, [0, 1], [20, 0]);
  const scale = useTransform(smoothProgress, [0, 1], scaleDimensions());
  const translate = useTransform(
    smoothProgress,
    [0, 1],
    compact ? [0, -24] : [0, -100]
  );

  if (compact) {
    return (
      <div
        ref={containerRef}
        className={`relative w-full flex items-center justify-center ${className}`}
      >
        <div
          className="w-full relative flex flex-col items-center"
          style={{
            perspective: '1000px',
          }}
        >
          {titleComponent && (
            <Header translate={translate} titleComponent={titleComponent} compact />
          )}
          <Card
            rotate={rotate}
            translate={translate}
            scale={scale}
            variant={variant}
          >
            {children}
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`h-[60rem] md:h-[80rem] flex items-center justify-center relative p-2 md:p-20 ${className}`}
      ref={containerRef}
    >
      <div
        className="py-10 md:py-40 w-full relative"
        style={{
          perspective: '1000px',
        }}
      >
        {titleComponent && (
          <Header translate={translate} titleComponent={titleComponent} />
        )}
        <Card rotate={rotate} translate={translate} scale={scale} variant={variant}>
          {children}
        </Card>
      </div>
    </div>
  );
};

export const Header = ({
  translate,
  titleComponent,
  compact = false,
}: {
  translate: MotionValue<number>;
  titleComponent: string | React.ReactNode;
  compact?: boolean;
}) => {
  return (
    <motion.div
      style={{
        translateY: translate,
      }}
      className={compact ? 'w-full flex justify-center' : 'max-w-5xl mx-auto text-center'}
    >
      {titleComponent}
    </motion.div>
  );
};

const SCROLL_CARD_SHADOW =
  '0 0 #0000004d, 0 9px 20px #0000004a, 0 37px 37px #00000042, 0 84px 50px #00000026, 0 149px 60px #0000000a, 0 233px 65px #00000003';

export const Card = ({
  rotate,
  scale,
  children,
  variant = 'tablet',
}: {
  rotate: MotionValue<number>;
  scale: MotionValue<number>;
  translate: MotionValue<number>;
  children: React.ReactNode;
  variant?: 'tablet' | 'frame';
}) => {
  if (variant === 'frame') {
    return (
      <motion.div
        style={{
          rotateX: rotate,
          scale,
          boxShadow: SCROLL_CARD_SHADOW,
          transformStyle: 'preserve-3d',
        }}
        className="w-full max-w-[332px] mx-auto rounded-[2.5rem] will-change-transform"
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      style={{
        rotateX: rotate,
        scale,
        boxShadow: SCROLL_CARD_SHADOW,
      }}
      className="max-w-5xl -mt-12 mx-auto h-[30rem] md:h-[40rem] w-full border-4 border-[#6C6C6C] p-2 md:p-6 bg-[#222222] rounded-[30px] shadow-2xl"
    >
      <div className="h-full w-full overflow-hidden rounded-2xl bg-gray-100 dark:bg-zinc-900 md:rounded-2xl md:p-4">
        {children}
      </div>
    </motion.div>
  );
};

export default ContainerScroll;
