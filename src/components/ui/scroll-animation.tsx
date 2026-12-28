import { cn } from '../../lib/utils';
import {
  motion,
  type HTMLMotionProps,
  type SVGMotionProps,
  type TargetAndTransition,
  type Variant,
  type Variants,
} from 'motion/react';
import React, { forwardRef } from 'react';

export type Direction = 'up' | 'down' | 'left' | 'right';

const SMOOTH_IOS_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const generateVariants = (
  direction: Direction,
  distance = 24
): { hidden: TargetAndTransition; visible: TargetAndTransition } => {
  const isHorizontal = direction === 'left' || direction === 'right';
  const safeDistance = Math.min(distance, 32);
  const value = direction === 'right' || direction === 'down' ? safeDistance : -safeDistance;

  return {
    hidden: isHorizontal
      ? { opacity: 0, x: value }
      : { opacity: 0, y: value },
    visible: {
      opacity: 1,
      ...(isHorizontal ? { x: 0 } : { y: 0 }),
      transition: {
        duration: 0.36,
        ease: SMOOTH_IOS_EASE,
      },
      transitionEnd: {
        transform: 'none',
      },
    },
  };
};

const defaultViewport = { amount: 0.3, margin: '0px 0px -200px 0px' };

type MotionComponentProps = HTMLMotionProps<'div'> & Partial<SVGMotionProps<any>>;

export interface ScrollAnimationProps extends Omit<MotionComponentProps, 'children'> {
  children: React.ReactNode;
  className?: string;
  variants?: {
    hidden?: Variant;
    visible?: Variant;
  };
  viewport?: {
    amount?: number | 'some' | 'all';
    margin?: string;
    once?: boolean;
  };
  delay?: number;
  direction?: Direction;
  distance?: number;
  skipInitialHide?: boolean;
}

const ScrollAnimation = forwardRef<HTMLDivElement, ScrollAnimationProps>(
  (
    {
      children,
      className,
      variants,
      viewport = defaultViewport,
      delay = 0,
      direction = 'down',
      distance = 100,
      skipInitialHide = false,
      ...rest
    },
    ref
  ) => {
    const generated = generateVariants(direction, distance);
    const hiddenVariant: Variant = variants?.hidden ?? generated.hidden;
    const rawVisible: Variant = variants?.visible ?? generated.visible;

    const visibleVariant: Variant =
      typeof rawVisible === 'function'
        ? rawVisible
        : {
            ...rawVisible,
            transition: {
              ...(rawVisible.transition ?? {}),
              delay,
            },
          };

    const modifiedVariants: Variants = {
      hidden: hiddenVariant,
      visible: visibleVariant,
    };

    if (skipInitialHide) {
      return (
        <div ref={ref} className={cn(className)}>
          {children}
        </div>
      );
    }

    return (
      <motion.div
        ref={ref}
        whileInView="visible"
        initial="hidden"
        variants={modifiedVariants}
        viewport={viewport}
        className={cn(className)}
        {...rest}
      >
        {children}
      </motion.div>
    );
  }
);

ScrollAnimation.displayName = 'ScrollAnimation';

export { ScrollAnimation };
export default ScrollAnimation;
